import type { Coordinate, Location, Route, PlaceCategory } from "./maps";

export interface PlannedStop extends Location {
  category: PlaceCategory;
  durationMinutes: number;
}

export interface TripPlan {
  title: string;
  origin: Location;
  destination: Location;
  stops: PlannedStop[];
  route: Route;
  totalDurationSeconds: number;
}

export type PlanStatus =
  | "success"
  | "clarification_required"
  | "confirmation_required"
  | "error";

export interface ActivePreference {
  key: string;
  value: unknown;
}

export interface PlanResponse {
  status: PlanStatus;
  message: string;
  plan: TripPlan | null;
  planId?: string;
  sessionId?: string;
  activePreferences?: ActivePreference[];
}

export interface ManualPlanRequest {
  origin?: string;
  destination: string;
  originPlaceId?: string;
  destinationPlaceId?: string;
  originCoordinates?: Coordinate;
}