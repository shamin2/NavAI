
import { PLACE_CATEGORIES } from "../constants/maps.constants.ts";
import type { AIPlanResponse, SelectedStop } from "../types/plan.ts";

const validStatuses = [
  "success",
  "clarification_required",
  "confirmation_required",
  "error"
];

// Validate non-empty text
function isValidText(value: unknown, maximumLength: number): value is string {
  return typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= maximumLength;
}

// Validate a selected stop
function isValidStop(value: unknown): value is SelectedStop {
  if (!value || typeof value !== "object") {
    return false;
  }

  const stop = value as SelectedStop;

  return (
    isValidText(stop.placeId, 255) &&
    PLACE_CATEGORIES.some(category => category === stop.category)
  );
}

// Validate structured AI response
export function isValidAIPlan(value: unknown): value is AIPlanResponse {
  if (!value || typeof value !== "object") {
    return false;
  }

  const plan = value as AIPlanResponse;

  if (!validStatuses.includes(plan.status) || !isValidText(plan.message, 2000)) {
    return false;
  }

  if (
    typeof plan.title !== "string" ||
    typeof plan.originPlaceId !== "string" ||
    typeof plan.destinationPlaceId !== "string" ||
    !Array.isArray(plan.stops) ||
    plan.stops.length > 8 ||
    !plan.stops.every(isValidStop)
  ) {
    return false;
  }

  if (plan.status === "clarification_required" || plan.status === "error") {
    return true;
  }

  if (
    !isValidText(plan.title, 255) ||
    !isValidText(plan.originPlaceId, 255) ||
    !isValidText(plan.destinationPlaceId, 255)
  ) {
    return false;
  }

  const stopIds = plan.stops.map(stop => stop.placeId);

  // Prevent duplication of intermediate stops
  if (new Set(stopIds).size !== stopIds.length) {
    return false;
  }

  // Prevent the origin or destination from appearing as an intermediate stop
  if (
    stopIds.includes(plan.originPlaceId) ||
    stopIds.includes(plan.destinationPlaceId)
  ) {
    return false;
  }

  return true;
}
