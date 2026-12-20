import type { PlaceCategory } from "../types/maps.ts";

const stopDurations: Record<PlaceCategory, number> = {
  fuel: 5,
  cafe: 15,
  restaurant: 45,
  pharmacy: 10,
  charging_station: 30
};

// Estimate time spent at a stop in minutes
export function estimateStopDuration(category: PlaceCategory) {
  return {
    category,
    durationMinutes: stopDurations[category],
    estimated: true
  };
}