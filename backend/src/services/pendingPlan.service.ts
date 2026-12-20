import { randomUUID } from "node:crypto";
import { Cache } from "../utils/cache.ts";
import * as tripService from "./trip.service.ts";
import type { TripPlan } from "../types/plan.ts";
import type { CreateTrip } from "../types/trip.ts";

interface PendingPlan {
  userId: string;
  plan: TripPlan;
}

// Pending plans expire after 15 minutes
const pendingPlans = new Cache<PendingPlan>(15 * 60 * 1000, 200);

// Create a pending plan
export function createPendingPlan(userId: string, plan: TripPlan) {
  const planId = randomUUID();
  pendingPlans.set(planId, { userId, plan });
  return planId;
}

// Retrieve a pending plan
export function getPendingPlan(userId: string, planId: string) {
  const pendingPlan = pendingPlans.get(planId);

  if (!pendingPlan || pendingPlan.userId !== userId) {
    return null;
  }

  return pendingPlan.plan;
}

// Confirm and save a trip
export async function confirmPendingPlan(userId: string, planId: string) {
  const plan = getPendingPlan(userId, planId);

  if (!plan) {
    return null;
  }

  const trip: CreateTrip = {
    title: plan.title,
    origin: plan.origin.address,
    destination: plan.destination.address,
    distanceMeters: plan.route.distanceMeters,
    durationSeconds: plan.totalDurationSeconds,
    idempotencyKey: planId,
    stops: plan.stops.map(stop => ({
      placeName: stop.name,
      placeId: stop.placeId,
      address: stop.address,
      durationMinutes: stop.durationMinutes
    }))
  };

  const savedTrip = await tripService.saveTrip(userId, trip);

  if (savedTrip) {
    pendingPlans.delete(planId);
  }

  return savedTrip;
}

// Cancel a pending plan
export function cancelPendingPlan(userId: string, planId: string) {
  const plan = getPendingPlan(userId, planId);

  if (!plan) {
    return false;
  }

  return pendingPlans.delete(planId);
}