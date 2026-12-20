import * as mapsService from "./maps.service.ts";
import { estimateStopDuration } from "../tools/duration.tools.ts";
import type { Location, NearbyPlace } from "../types/maps.ts";
import type { AIPlanResponse, PlanResponse, PlannedStop } from "../types/plan.ts";

// Construct a trip using verified locations
export async function buildTripPlan(aiPlan: AIPlanResponse, verifiedLocations: Map<string, Location | NearbyPlace>): Promise<PlanResponse> {
  if (aiPlan.status === "clarification_required" || aiPlan.status === "error") {
    return {
      status: aiPlan.status,
      message: aiPlan.message,
      plan: null
    };
  }

  if (!aiPlan.title || !aiPlan.originPlaceId || !aiPlan.destinationPlaceId || !aiPlan.stops) {
    throw new Error("Incomplete trip plan");
  }

  const origin = verifiedLocations.get(aiPlan.originPlaceId);
  const destination = verifiedLocations.get(aiPlan.destinationPlaceId);

  if (!origin || !destination) {
    throw new Error("Unverified origin or destination");
  }

  const stops: PlannedStop[] = [];

  // Resolve each stop using verified mapping results
  for (const selectedStop of aiPlan.stops) {
    const location = verifiedLocations.get(selectedStop.placeId);

    if (!location) {
      throw new Error("Unverified stop location");
    }

    if (!("category" in location) || location.category !== selectedStop.category) {
      throw new Error("Unverified stop category");
    }

    const duration = estimateStopDuration(location.category);

    stops.push({
      ...location,
      category: location.category,
      durationMinutes: duration.durationMinutes
    });
  }

  // Calculate the route using verified coordinates
  const route = await mapsService.calculateRoute([
    origin,
    ...stops,
    destination
  ]);

  // Calculate total time spent at stops
  const stopDurationSeconds = stops.reduce(
    (total, stop) => total + stop.durationMinutes * 60,
    0
  );

  return {
    status: "confirmation_required",
    message: "Your trip is ready. Please review and confirm.",
    plan: {
      title: aiPlan.title,
      origin,
      destination,
      stops,
      route,
      totalDurationSeconds: route.durationSeconds + stopDurationSeconds
    }
  };
}