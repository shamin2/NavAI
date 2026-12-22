
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.ts";

describe("NavAI REST API", () => {
  it("TC19 - health endpoint is available", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
  });

  it("TC20 - rejects an empty AI request", async () => {
    const response = await request(app)
      .post("/api/plan")
      .send({ message: "" });

    expect(response.status).toBe(400);
  });

  it("TC21 - rejects an incomplete manual trip", async () => {
    const response = await request(app)
      .post("/api/plan/manual")
      .send({ origin: "Memorial University" });

    expect(response.status).toBe(400);
  });

  it("TC22 - rejects an invalid preference", async () => {
    const response = await request(app)
      .put("/api/preferences?key=fuel_type")
      .send({ value: "invalid" });

    expect(response.status).toBe(400);
  });

  it("TC23 - rejects an invalid plan ID", async () => {
    const response = await request(app)
      .post("/api/plan/invalid-id/confirm");

    expect(response.status).toBe(400);
  });

  it("TC24 - rejects an invalid geocoding request", async () => {
    const response = await request(app)
      .get("/api/maps/geocode")
      .query({ query: "" });

    expect(response.status).toBe(400);
  });

  it("TC25 - handles an unknown endpoint", async () => {
    const response = await request(app)
      .get("/api/unknown");

    expect(response.status).toBe(404);
  });
});
