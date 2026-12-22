
import * as mapsAdapter from "../adapters/maps.adapter.ts";
import type { Coordinate, PlaceCategory } from "../types/maps.ts";

export function searchLocation(query: string) {
  return mapsAdapter.geocodePlace(query.trim());
}

export function getNearbyPlaces(latitude: number, longitude: number, category: PlaceCategory, radius: number) {
  return mapsAdapter.searchNearbyPlaces(latitude, longitude, category, radius);
}

export function calculateRoute(stops: Coordinate[]) {
  return mapsAdapter.computeRoute(stops);
}

export function getCurrentLocationName(latitude: number, longitude: number) {
  return mapsAdapter.reverseGeocode(latitude, longitude);
}
