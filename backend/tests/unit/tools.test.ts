
import { describe, it, expect } from "vitest";
import { executeMapTool } from "../../src/tools/maps.executor.ts";

describe("AI tool security and validation", () => {
  it("TC13 - rejects an unauthorized tool", async () => {
    await expect(
      executeMapTool("delete_database", {})
    ).rejects.toThrow();
  });

  it("TC14 - rejects an empty geocoding query", async () => {
    await expect(
      executeMapTool("geocode_place", { query: "" })
    ).rejects.toThrow();
  });

  it("TC15 - rejects invalid coordinates", async () => {
    await expect(
      executeMapTool("search_nearby_places", {
        latitude: 200,
        longitude: -52,
        category: "fuel",
        radius: 2000
      })
    ).rejects.toThrow();
  });

  it("TC16 - rejects an excessive search radius", async () => {
    await expect(
      executeMapTool("search_nearby_places", {
        latitude: 47.56,
        longitude: -52.71,
        category: "fuel",
        radius: 100000
      })
    ).rejects.toThrow();
  });

  it("TC17 - rejects an incomplete route", async () => {
    await expect(
      executeMapTool("compute_route", { stops: [] })
    ).rejects.toThrow();
  });

  it("TC18 - requires confirmation before saving", async () => {
    const result = await executeMapTool("save_trip", {
      title: "Test trip"
    });

    expect(result).toMatchObject({
      status: "confirmation_required",
      saved: false
    });
  });
});
