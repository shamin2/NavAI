import { describe, it, expect } from "vitest";
import { isValidAIPlan } from "../../src/validators/plan.validator.ts";
import { estimateStopDuration } from "../../src/tools/duration.tools.ts";
import { Cache } from "../../src/utils/cache.ts";
import { withTimeout } from "../../src/utils/timeout.ts";

const validPlan = {
  status: "confirmation_required",
  message: "Trip is ready",
  title: "Trip to Avalon Mall",
  originPlaceId: "origin-1",
  destinationPlaceId: "destination-1",
  stops: []
};

describe("AI plan validation", () => {
  it("TC01 - accepts a valid plan", () => {
    expect(isValidAIPlan(validPlan)).toBe(true);
  });

  it("TC02 - rejects an incomplete plan", () => {
    expect(isValidAIPlan({})).toBe(false);
  });

  it("TC03 - rejects an invalid status", () => {
    expect(isValidAIPlan({
      ...validPlan,
      status: "unknown"
    })).toBe(false);
  });

  it("TC04 - rejects duplicate stops", () => {
    expect(isValidAIPlan({
      ...validPlan,
      stops: [
        { placeId: "stop-1", category: "fuel" },
        { placeId: "stop-1", category: "fuel" }
      ]
    })).toBe(false);
  });

  it("TC05 - rejects an invalid stop category", () => {
    expect(isValidAIPlan({
      ...validPlan,
      stops: [
        { placeId: "stop-1", category: "invalid" }
      ]
    })).toBe(false);
  });
});

describe("Stop duration estimation", () => {
  it("TC06 - estimates a fuel stop", () => {
    expect(estimateStopDuration("fuel").durationMinutes).toBe(5);
  });

  it("TC07 - estimates a coffee stop", () => {
    expect(estimateStopDuration("cafe").durationMinutes).toBe(15);
  });
});

describe("Cache", () => {
  it("TC08 - stores and retrieves data", () => {
    const cache = new Cache<string>(1000);

    cache.set("location", "St. John's");

    expect(cache.get("location")).toBe("St. John's");
  });

  it("TC09 - removes cached data", () => {
    const cache = new Cache<string>(1000);

    cache.set("location", "St. John's");
    cache.delete("location");

    expect(cache.get("location")).toBeUndefined();
  });

  it("TC10 - removes expired data", async () => {
    const cache = new Cache<string>(10);

    cache.set("location", "St. John's");

    await new Promise(resolve => setTimeout(resolve, 30));

    expect(cache.get("location")).toBeUndefined();
  });
});

describe("Timeout handling", () => {
  it("TC11 - returns a successful response", async () => {
    const result = await withTimeout(async () => "Success", 100);

    expect(result).toBe("Success");
  });

  it("TC12 - rejects a slow operation", async () => {
    await expect(
      withTimeout(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
      }, 10)
    ).rejects.toThrow("Request timed out");
  });
});
