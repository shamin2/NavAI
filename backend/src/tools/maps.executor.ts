import * as mapsService from "../services/maps.service.ts";
import { PLACE_CATEGORIES } from "../constants/maps.constants.ts";
import { estimateStopDuration } from "./duration.tools.ts";
import { requestTripConfirmation } from "./trip.tools.ts";
import type { Coordinate, PlaceCategory } from "../types/maps.ts";

// Validate geographical coordinates
function isValidCoordinate(value: unknown): value is Coordinate {
  if (!value || typeof value !== "object") {
    return false;
  }

  const coordinate = value as Coordinate;

  return (
    Number.isFinite(coordinate.latitude) &&
    Number.isFinite(coordinate.longitude) &&
    Math.abs(coordinate.latitude) <= 90 &&
    Math.abs(coordinate.longitude) <= 180
  );
}

// Execute an approved tool
export async function executeMapTool(name: string, args: Record<string, unknown>) {
  switch (name) {
    case "geocode_place": {
      const { query } = args;

      if (typeof query !== "string" || !query.trim() || query.length > 200) {
        throw new Error("Invalid location query");
      }

      return mapsService.searchLocation(query);
    }

    case "search_nearby_places": {
      const { latitude, longitude, category, radius } = args;

      if (!isValidCoordinate({ latitude, longitude })) {
        throw new Error("Invalid coordinates");
      }

      if (!PLACE_CATEGORIES.some(value => value === category)) {
        throw new Error("Invalid place category");
      }

      if (typeof radius !== "number" || !Number.isFinite(radius) || radius <= 0 || radius > 5000) {
        throw new Error("Invalid search radius");
      }

      return mapsService.getNearbyPlaces(
        latitude as number,
        longitude as number,
        category as PlaceCategory,
        radius
      );
    }

    case "compute_route": {
      const { stops } = args;

      if (!Array.isArray(stops) || stops.length < 2 || stops.length > 10) {
        throw new Error("Invalid route stops");
      }

      if (!stops.every(isValidCoordinate)) {
        throw new Error("Invalid stop coordinates");
      }

      return mapsService.calculateRoute(stops);
    }

    case "estimate_stop_duration": {
      const { category } = args;

      if (!PLACE_CATEGORIES.some(value => value === category)) {
        throw new Error("Invalid place category");
      }

      return estimateStopDuration(category as PlaceCategory);
    }

    case "save_trip": {
      const { title } = args;

      if (typeof title !== "string" || !title.trim() || title.length > 255) {
        throw new Error("Invalid trip title");
      }

      return requestTripConfirmation(title);
    }

    default:
      throw new Error("Unknown tool");
  }
}