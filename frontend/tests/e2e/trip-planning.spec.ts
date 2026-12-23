import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const timeoutMessage = "AI planning timed out. Please use manual trip planning.";

function waitForApiResponse(page: Page, method: string, path: RegExp) {
  return page.waitForResponse(response =>
    response.request().method() === method &&
    path.test(new URL(response.url()).pathname)
  );
}

async function selectPlace(page: Page, label: "Starting point" | "Destination", query: string) {
  await page.getByLabel(label, { exact: true }).fill(query);
  const pending = waitForApiResponse(page, "GET", /^\/api\/maps\/geocode\/?$/);
  await page.getByRole("button", { name: `Search ${label.toLowerCase()}`, exact: true }).click();
  const response = await pending;
  expect(response.ok()).toBe(true);
  const locations: { name: string; address: string }[] = await response.json();
  expect(locations.length).toBeGreaterThan(0);
  const [first] = locations;
  if (locations.length > 1 && first) {
    await page.getByRole("button", { name: `${first.name} ${first.address}`, exact: true }).first().click();
  }
}

async function previewManualTrip(page: Page) {
  await page.getByRole("button", { name: "Manual", exact: true }).click();
  await selectPlace(page, "Starting point", "Memorial University of Newfoundland");
  await selectPlace(page, "Destination", "Avalon Mall");
  const pending = waitForApiResponse(page, "POST", /^\/api\/plan\/manual\/?$/);
  await page.getByRole("button", { name: "Calculate route", exact: true }).click();
  const response = await pending;
  expect(response.ok()).toBe(true);
  const result = await response.json();
  expect(result.status).toBe("confirmation_required");
  expect(result.plan.route.distanceMeters).toBeGreaterThan(0);
  await expect(page.getByRole("heading", { name: "Review your journey" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirm trip", exact: true })).toBeEnabled();
}

test("confirms a manual trip and finds it in saved history", async ({ page }) => {
  await page.goto("/");
  await previewManualTrip(page);
  const pending = waitForApiResponse(page, "POST", /^\/api\/plan\/[^/]+\/confirm\/?$/);
  await page.getByRole("button", { name: "Confirm trip", exact: true }).click();
  const response = await pending;
  expect(response.ok()).toBe(true);
  const savedTrip = await response.json();
  expect(savedTrip.id).toBeTruthy();
  await expect(page.getByRole("heading", { name: "Journey saved" })).toBeVisible();
  const history = await page.request.get(new URL("/api/trips", response.url()).href);
  expect(history.ok()).toBe(true);
  expect(await history.json()).toContainEqual(expect.objectContaining({ id: savedTrip.id }));
});

test("uses manual planning after a smart planning timeout", async ({ page }) => {
  await page.route(url => /^\/api\/plan\/?$/.test(url.pathname), async route => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }
    await route.fulfill({
      status: 504,
      headers: { "access-control-allow-origin": new URL(page.url()).origin },
      json: { status: "error", message: timeoutMessage, plan: null }
    });
  });
  await page.goto("/");
  await page.getByRole("textbox", { name: "Trip request" }).fill(
    "Plan a trip from Memorial University to Avalon Mall in St. John's."
  );
  const pending = waitForApiResponse(page, "POST", /^\/api\/plan\/?$/);
  await page.getByRole("button", { name: "Send message" }).click();
  expect((await pending).status()).toBe(504);
  await expect(page.getByRole("alert")).toContainText(/timed out|manual trip planning|504/i);
  await previewManualTrip(page);
});