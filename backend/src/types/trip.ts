export type TripStatus = "planned" | "active" | "completed" | "cancelled";

export interface Trip {
  id: string;
  user_id: string;
  title: string;
  origin: string;
  destination: string;
  distance_meters: number | null;
  duration_seconds: number | null;
  status: TripStatus;
  idempotency_key: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface TripStop {
  id: string;
  trip_id: string;
  place_name: string;
  place_id: string | null;
  address: string;
  stop_order: number;
  duration_minutes: number;
}

export interface CreateTripStop {
  placeName: string;
  placeId?: string;
  address: string;
  durationMinutes: number;
}

export interface CreateTrip {
  title: string;
  origin: string;
  destination: string;
  distanceMeters: number;
  durationSeconds: number;
  idempotencyKey: string;
  stops: CreateTripStop[];
}
