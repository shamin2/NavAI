import * as mapsAdapter from "../adapters/maps.adapter.ts";
import type { PlaceCategory, Coordinate } from "../types/maps.ts";

// Search for a location
export function searchLocation(query: string) {
  return mapsAdapter.geocodePlace(query.trim());
}

// Search for nearby places
export function getNearbyPlaces(latitude: number, longitude: number, category: PlaceCategory, radius: number) {
  return mapsAdapter.searchNearbyPlaces(latitude, longitude, category, radius);
}

// Calculate driving route
export function calculateRoute(stops: Coordinate[]) {
  return mapsAdapter.computeRoute(stops);
}