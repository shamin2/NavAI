import * as mapsService from "./maps.service.ts";
import type { Coordinate, Location } from "../types/maps.ts";
import type { PlanResponse } from "../types/plan.ts";

export async function createManualPlan(
  originQuery: string,
  destinationQuery: string,
  originPlaceId?: string,
  destinationPlaceId?: string,
  originCoordinates?: Coordinate
): Promise<PlanResponse> {
  let origin: Location | undefined;

  if (originCoordinates) {
    const area = await mapsService.getCurrentLocationName(
      originCoordinates.latitude,
      originCoordinates.longitude
    );

    origin = {
      placeId: "current-location",
      name: "Current location",
      address: area,
      latitude: originCoordinates.latitude,
      longitude: originCoordinates.longitude
    };
  } else {
    const origins = await mapsService.searchLocation(originQuery);

    origin = originPlaceId
      ? origins.find(location => location.placeId === originPlaceId)
      : origins.length === 1 ? origins[0] : undefined;
  }

  const destinations = await mapsService.searchLocation(destinationQuery);

  const destination = destinationPlaceId
    ? destinations.find(location => location.placeId === destinationPlaceId)
    : destinations.length === 1 ? destinations[0] : undefined;

  if (!origin || !destination) {
    return {
      status: "clarification_required",
      message: "Please select verified origin and destination locations.",
      plan: null
    };
  }

  const route = await mapsService.calculateRoute([origin, destination]);

  const originLabel = origin.placeId === "current-location"
    ? origin.address.trim() || origin.name
    : origin.name;

  return {
    status: "confirmation_required",
    message: "Your manual trip is ready. Please review and confirm.",
    plan: {
      title: `${originLabel} to ${destination.name}`.slice(0, 255),
      origin,
      destination,
      stops: [],
      route,
      totalDurationSeconds: route.durationSeconds
    }
  };
}