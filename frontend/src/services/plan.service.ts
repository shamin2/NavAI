import api from "./api";
import type { PlanResponse, ManualPlanRequest } from "../types/plan";
import type { TripDetails } from "../types/trip";

export async function createAIPlan(message: string, sessionId?: string) {
  const response = await api.post<PlanResponse>("/plan", {
    message,
    sessionId
  });

  return response.data;
}

export async function createManualPlan(request: ManualPlanRequest) {
  const response = await api.post<PlanResponse>("/plan/manual", request);

  return response.data;
}

export async function confirmPlan(planId: string) {
  const response = await api.post<TripDetails>(`/plan/${planId}/confirm`);

  return response.data;
}

export async function cancelPlan(planId: string) {
  const response = await api.delete(`/plan/${planId}`);

  return response.data;
}

export async function deleteSession(sessionId: string) {
  const response = await api.delete(`/plan/sessions/${sessionId}`);

  return response.data;
}