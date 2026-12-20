import api from "./api";
import type { Coordinate, Location, NearbyPlace, PlaceCategory, Route } from "../types/maps";

export async function geocodePlace(query: string) {
  const response = await api.get<Location[]>("/maps/geocode", {
    params: { query }
  });

  return response.data;
}

export async function searchNearbyPlaces(
  latitude: number,
  longitude: number,
  category: PlaceCategory,
  radius = 2000
) {
  const response = await api.get<NearbyPlace[]>("/maps/nearby", {
    params: {
      latitude,
      longitude,
      category,
      radius
    }
  });

  return response.data;
}

export async function computeRoute(stops: Coordinate[]) {
  const response = await api.post<Route>("/maps/route", {
    stops
  });

  return response.data;
}