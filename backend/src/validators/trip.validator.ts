import type { CreateTrip, CreateTripStop } from "../types/trip.ts";

// Validate text fields
function isValidText(value: unknown, maximumLength: number): value is string {
  return typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= maximumLength;
}

// Validate non-negative integers
function isValidNumber(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 2147483647;
}

// Validate an individual stop
function isValidStop(value: unknown): value is CreateTripStop {
  if (!value || typeof value !== "object") {
    return false;
  }

  const stop = value as CreateTripStop;

  return (
    isValidText(stop.placeName, 255) &&
    isValidText(stop.address, 500) &&
    (stop.placeId === undefined || isValidText(stop.placeId, 255)) &&
    isValidNumber(stop.durationMinutes)
  );
}

// Validate trip creation data
export function isValidTrip(value: unknown): value is CreateTrip {
  if (!value || typeof value !== "object") {
    return false;
  }

  const trip = value as CreateTrip;

  return (
    isValidText(trip.title, 255) &&
    isValidText(trip.origin, 500) &&
    isValidText(trip.destination, 500) &&
    isValidNumber(trip.distanceMeters) &&
    isValidNumber(trip.durationSeconds) &&
    isValidText(trip.idempotencyKey, 255) &&
    Array.isArray(trip.stops) &&
    trip.stops.length <= 8 &&
    trip.stops.every(isValidStop)
  );
}