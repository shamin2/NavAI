import * as tripRepository from "../repositories/trip.repository.ts";
import type { CreateTrip } from "../types/trip.ts";

// Retrieve trip history
export async function getTrips(userId: string) {
  return tripRepository.findTrips(userId);
}

// Retrieve a trip with its stops
export async function getTrip(userId: string, tripId: string) {
  const trip = await tripRepository.findTripById(userId, tripId);

  if (!trip) {
    return null;
  }

  const stops = await tripRepository.findTripStops(userId, tripId);

  return {
    ...trip,
    stops
  };
}

// Save a trip
export async function saveTrip(userId: string, trip: CreateTrip) {
  const savedTrip = await tripRepository.createTrip(userId, trip);
  return getTrip(userId, savedTrip.id);
}

// Remove a trip
export async function removeTrip(userId: string, tripId: string) {
  return tripRepository.deleteTrip(userId, tripId);
}