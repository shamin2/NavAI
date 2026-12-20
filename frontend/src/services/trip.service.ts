import api from "./api";
import type { Trip, TripDetails } from "../types/trip";

export async function getTrips() {
  const response = await api.get<Trip[]>("/trips");

  return response.data;
}

export async function getTrip(id: string) {
  const response = await api.get<TripDetails>(`/trips/${id}`);

  return response.data;
}

export async function deleteTrip(id: string) {
  const response = await api.delete(`/trips/${id}`);

  return response.data;
}