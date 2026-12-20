import type { Location, Route, PlaceCategory } from "./maps.ts";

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

export interface SelectedStop {
  placeId: string;
  category: PlaceCategory;
}

export interface AIPlanResponse {
  status: PlanStatus;
  message: string;
  title: string;
  originPlaceId: string;
  destinationPlaceId: string;
  stops: SelectedStop[];
}