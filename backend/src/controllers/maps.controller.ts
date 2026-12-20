import { Router } from "express";
import * as mapsService from "../services/maps.service.ts";
import type { PlaceCategory } from "../types/maps.ts";

const router = Router();
const categories = ["fuel", "cafe", "restaurant", "pharmacy", "charging_station"];

// Search for a location
router.get("/geocode", async (req, res) => {
  const query = req.query.query;

  if (typeof query !== "string" || !query.trim() || query.length > 200) {
    res.status(400).json({ message: "Invalid location query" });
    return;
  }

  try {
    const locations = await mapsService.searchLocation(query);
    res.status(200).json(locations);
  } catch {
    res.status(502).json({ message: "Location provider is unavailable" });
  }
});

// Search for nearby places
router.get("/nearby", async (req, res) => {
  const latitude = Number(req.query.latitude);
  const longitude = Number(req.query.longitude);
  const category = req.query.category;
  const radius = Number(req.query.radius ?? 2000);

  if (typeof req.query.latitude !== "string" || !req.query.latitude.trim() ||
      typeof req.query.longitude !== "string" || !req.query.longitude.trim() ||
      !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180 ||
      typeof category !== "string" || !categories.includes(category) ||
      !Number.isFinite(radius) || radius <= 0 || radius > 5000) {
    res.status(400).json({ message: "Invalid search parameters" });
    return;
  }

  try {
    const places = await mapsService.getNearbyPlaces(latitude, longitude, category as PlaceCategory, radius);
    res.status(200).json(places);
  } catch {
    res.status(502).json({ message: "Nearby place provider is unavailable" });
  }
});

// Calculate driving route
router.post("/route", async (req, res) => {
  const stops = req.body?.stops;

  if (!Array.isArray(stops) || stops.length < 2 || stops.length > 10) {
    res.status(400).json({ message: "Between 2 and 10 stops are required" });
    return;
  }

  for (const stop of stops) {
    if (!stop ||
        !Number.isFinite(stop.latitude) ||
        !Number.isFinite(stop.longitude) ||
        Math.abs(stop.latitude) > 90 ||
        Math.abs(stop.longitude) > 180) {
      res.status(400).json({ message: "Invalid coordinates" });
      return;
    }
  }

  try {
    const route = await mapsService.calculateRoute(stops);
    res.status(200).json(route);
  } catch {
    res.status(502).json({ message: "Unable to calculate route" });
  }
});

export default router;