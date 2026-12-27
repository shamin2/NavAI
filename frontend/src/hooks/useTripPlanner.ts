import { useState, useRef } from "react";
import {
  createAIPlan,
  createManualPlan,
  confirmPlan,
  cancelPlan
} from "../services/plan.service";
import { getErrorMessage } from "../utils/error";
import type { ChatMessage } from "../types/chat";
import type { PlanResponse, ManualPlanRequest } from "../types/plan";
import type { TripDetails } from "../types/trip";

export function useTripPlanner() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [result, setResult] = useState<PlanResponse | null>(null);
  const [sessionId, setSessionId] = useState<string>();
  const [savedTrip, setSavedTrip] = useState<TripDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [confirmationError, setConfirmationError] = useState("");
  const [routeNotice, setRouteNotice] = useState("");
  const requestVersion = useRef(0);
  const requestPending = useRef(false);
  const confirmationPending = useRef(false);

  function addMessage(role: ChatMessage["role"], content: string) {
    setMessages(previous => [
      ...previous,
      { id: crypto.randomUUID(), role, content }
    ]);
  }

  async function executePlanningRequest(operation: () => Promise<PlanResponse>, isAI: boolean) {
    if (requestPending.current || confirmationPending.current) return;

    const version = ++requestVersion.current;
    requestPending.current = true;

    setLoading(true);
    setError("");
    setConfirmationError("");
    const hasPreviousRoute = !!result?.plan;
    const previousRouteNotice = hasPreviousRoute ? "Showing your previous route. No new route was calculated." : "";
    setRouteNotice(hasPreviousRoute ? "Showing your previous route while planning the new trip." : "");

    try {
      const response = await operation();

      if (version !== requestVersion.current) return;

      if (response.plan && (response.status === "confirmation_required" || response.status === "success")) {
        setResult(response);
        setSavedTrip(null);
        setRouteNotice("");
      } else {
        setRouteNotice(previousRouteNotice);
      }

      if (isAI && response.sessionId) {
        setSessionId(response.sessionId);
      }

      if (response.status === "error") {
        setError(response.message);
      } else if (isAI) {
        addMessage("assistant", response.message);
      } else if (response.status === "clarification_required") {
        setError(response.message);
      }
    } catch (error) {
      if (version !== requestVersion.current) return;

      setRouteNotice(previousRouteNotice);
      setError(getErrorMessage(error));
    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
        requestPending.current = false;
      }
    }
  }

  async function sendMessage(message: string) {
    const trimmedMessage = message.trim();

    if (!trimmedMessage || requestPending.current || confirmationPending.current) return;

    addMessage("user", trimmedMessage);

    await executePlanningRequest(
      () => createAIPlan(trimmedMessage, sessionId),
      true
    );
  }

  async function planManually(request: ManualPlanRequest) {
    await executePlanningRequest(
      () => createManualPlan(request),
      false
    );
  }

  async function confirmTrip() {
    if (
      !result?.planId ||
      result.status !== "confirmation_required" ||
      savedTrip ||
      requestPending.current ||
      confirmationPending.current
    ) return;

    confirmationPending.current = true;
    setConfirming(true);
    setConfirmationError("");

    try {
      const trip = await confirmPlan(result.planId);
      setSavedTrip(trip);
    } catch (error) {
      setConfirmationError(getErrorMessage(error));
    } finally {
      setConfirming(false);
      confirmationPending.current = false;
    }
  }

  async function cancelTrip() {
    if (
      !result?.planId ||
      savedTrip ||
      requestPending.current ||
      confirmationPending.current
    ) return;

    confirmationPending.current = true;
    setConfirming(true);
    setConfirmationError("");

    try {
      await cancelPlan(result.planId);
      setResult(null);
      setRouteNotice("");
    } catch (error) {
      setConfirmationError(getErrorMessage(error));
    } finally {
      setConfirming(false);
      confirmationPending.current = false;
    }
  }

  function resetPlanner() {
    if (confirmationPending.current) return false;

    requestVersion.current++;
    requestPending.current = false;

    setMessages([]);
    setResult(null);
    setSessionId(undefined);
    setSavedTrip(null);
    setLoading(false);
    setConfirming(false);
    setError("");
    setConfirmationError("");
    setRouteNotice("");

    return true;
  }

  return {
    messages,
    result,
    savedTrip,
    loading,
    confirming,
    error,
    confirmationError,
    routeNotice,
    sendMessage,
    planManually,
    confirmTrip,
    cancelTrip,
    resetPlanner
  };
}