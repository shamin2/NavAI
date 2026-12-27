import { expect, test } from "@playwright/test";
import type { PlanResponse } from "../../src/types/plan";

const origin = {
  placeId: "origin",
  name: "Memorial University",
  address: "St. John's, Newfoundland and Labrador",
  latitude: 47.5733,
  longitude: -52.7352
};

function preview(name: string, distanceMeters: number): PlanResponse {
  const destination = {
    placeId: name,
    name,
    address: "St. John's, Newfoundland and Labrador",
    latitude: 47.5614,
    longitude: -52.754
  };

  return {
    status: "confirmation_required",
    message: "Your trip is ready. Please review and confirm.",
    planId: name,
    sessionId: "f12ebb9d-4e53-4838-81e9-1486c87be015",
    plan: {
      title: `${origin.name} to ${name}`,
      origin,
      destination,
      stops: [],
      route: { distanceMeters, durationSeconds: 300, geometry: [origin, destination] },
      totalDurationSeconds: 300
    }
  };
}

test("keeps the previous route on timeout and accepts the next request", async ({ page }) => {
  let requests = 0;
  let releaseSecondRequest!: () => void;
  const secondRequestGate = new Promise<void>(resolve => { releaseSecondRequest = resolve; });

  await page.route(url => /^\/api\/plan\/?$/.test(url.pathname), async route => {
    const headers = { "access-control-allow-origin": new URL(page.url()).origin };
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({
        status: 204,
        headers: { ...headers, "access-control-allow-methods": "POST", "access-control-allow-headers": "Content-Type" }
      });
      return;
    }

    requests++;
    if (requests === 2) {
      await secondRequestGate;
      await route.fulfill({
        status: 504,
        headers,
        json: { status: "error", message: "AI planning timed out. Please use manual trip planning.", plan: null }
      });
      return;
    }

    const plan = requests === 1 ? preview("Avalon Mall", 2500) : preview("Walmart", 5400);
    await route.fulfill({ headers, json: plan });
  });

  await page.goto("/");
  const input = page.getByRole("textbox", { name: "Trip request" });
  const send = page.getByRole("button", { name: "Send message" });
  const confirm = page.getByRole("button", { name: /Confirm trip|Processing/ });

  await input.fill("Drive to Avalon Mall");
  await send.click();
  await expect(page.getByText("2.50 km", { exact: true })).toBeVisible();

  await input.fill("Find a coffee shop and gas station along the way");
  await send.click();

  try {
    await expect(page.getByText("Showing your previous route while planning the new trip.")).toBeVisible();
    await expect(page.getByText("2.50 km", { exact: true })).toBeVisible();
    await expect(confirm).toBeDisabled();
  } finally {
    releaseSecondRequest();
  }

  await expect(page.getByRole("alert")).toContainText("AI planning timed out.");
  await expect(page.getByText("Showing your previous route. No new route was calculated.")).toBeVisible();
  await expect(page.getByText("2.50 km", { exact: true })).toBeVisible();

  await input.fill("Drive to Walmart");
  await send.click();
  await expect(page.getByText("5.40 km", { exact: true })).toBeVisible();
  await expect(page.getByText("Showing your previous route.", { exact: false })).toHaveCount(0);
});
