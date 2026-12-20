export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface Location extends Coordinate {
  placeId: string;
  name: string;
  address: string;
}

export type PlaceCategory =
  | "fuel"
  | "cafe"
  | "restaurant"
  | "pharmacy"
  | "charging_station";

export interface NearbyPlace extends Location {
  category: PlaceCategory;
}

export interface Route {
  distanceMeters: number;
  durationSeconds: number;
  geometry: Coordinate[];
}