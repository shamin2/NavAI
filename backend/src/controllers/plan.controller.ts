import { Router } from "express";
import { planTrip } from "../agents/trip.agent.ts";
import * as pendingPlanService from "../services/pendingPlan.service.ts";
import * as sessionService from "../services/session.service.ts";
import { createManualPlan } from "../services/manualPlan.service.ts";
import { withTimeout, TimeoutError } from "../utils/timeout.ts";
import type { Coordinate } from "../types/maps.ts";

const router = Router();

function getUserId() {
  const userId = process.env.DEMO_USER_ID;

  if (!userId) {
    throw new Error("Demo user is missing");
  }

  return userId;
}

function isValidText(value: unknown, maximumLength: number): value is string {
  return typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= maximumLength;
}

function isValidId(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function isValidCoordinate(value: unknown): value is Coordinate {
  if (!value || typeof value !== "object") return false;

  const coordinate = value as Coordinate;

  return typeof coordinate.latitude === "number" &&
    typeof coordinate.longitude === "number" &&
    Number.isFinite(coordinate.latitude) &&
    Number.isFinite(coordinate.longitude) &&
    Math.abs(coordinate.latitude) <= 90 &&
    Math.abs(coordinate.longitude) <= 180;
}

// Generate an AI trip plan
router.post("/", async (req, res) => {
  const { message, sessionId } = req.body ?? {};

  if (
    !isValidText(message, 2000) ||
    (sessionId !== undefined && !isValidId(sessionId))
  ) {
    return res.status(400).json({
      status: "error",
      message: "Invalid trip request",
      plan: null
    });
  }

  const startTime = Date.now();

  try {
    const userId = getUserId();
    const session = await sessionService.getSession(userId, sessionId);

    if (!session) {
      return res.status(404).json({
        status: "error",
        message: "Session not found or expired",
        plan: null
      });
    }

    const messages = [
      ...session.context.messages,
      `User: ${message.trim()}`
    ].slice(-5);

    console.log("AI planning started");
    console.log("Gemini model:", process.env.GEMINI_MODEL);

    const result = await withTimeout(
      signal => planTrip(messages.join("\n"), userId, signal),
      10000
    );

    result.sessionId = session.id;

    // Retain context only when clarification is needed
    if (result.status === "clarification_required") {
      await sessionService.saveSessionContext(userId, session.id, [
        ...messages,
        `Assistant: ${result.message}`
      ]);
    } else {
      await sessionService.saveSessionContext(userId, session.id, []);
    }

    if (result.status === "confirmation_required" && result.plan) {
      result.planId = pendingPlanService.createPendingPlan(userId, result.plan);
    }

    console.log("AI planning completed:", result.status);
    console.log("Execution time:", Date.now() - startTime, "ms");

    res.status(200).json(result);
  } catch (error) {
    const timedOut = error instanceof TimeoutError;

    // Log diagnostic information without exposing API credentials
    const errorMessage = error instanceof Error
      ? error.message
      : "Unknown error";

    const apiKey = process.env.GEMINI_API_KEY;
    const safeMessage = apiKey
      ? errorMessage.split(apiKey).join("[REDACTED]")
      : errorMessage;

    console.error("AI planning failed:", safeMessage);
    console.error("Execution time:", Date.now() - startTime, "ms");

    res.status(timedOut ? 504 : 503).json({
      status: "error",
      message: timedOut
        ? "AI planning timed out. Please use manual trip planning."
        : "AI planning is unavailable. Please use manual trip planning.",
      plan: null
    });
  }
});

// Generate a manual trip plan
router.post("/manual", async (req, res) => {
  const {
    origin,
    destination,
    originPlaceId,
    destinationPlaceId,
    originCoordinates
  } = req.body ?? {};

  const usesCurrentLocation = originCoordinates !== undefined;

  if (
    (!usesCurrentLocation && !isValidText(origin, 200)) ||
    (usesCurrentLocation && !isValidCoordinate(originCoordinates)) ||
    !isValidText(destination, 200) ||
    (originPlaceId !== undefined && !isValidText(originPlaceId, 255)) ||
    (destinationPlaceId !== undefined && !isValidText(destinationPlaceId, 255))
  ) {
    return res.status(400).json({
      status: "error",
      message: "Invalid origin or destination",
      plan: null
    });
  }

  try {
    const userId = getUserId();

    const result = await createManualPlan(
      usesCurrentLocation ? "Current location" : origin.trim(),
      destination.trim(),
      usesCurrentLocation ? undefined : originPlaceId,
      destinationPlaceId,
      originCoordinates
    );

    if (result.status === "confirmation_required" && result.plan) {
      result.planId = pendingPlanService.createPendingPlan(userId, result.plan);
    }

    res.status(200).json(result);
  } catch {
    res.status(502).json({
      status: "error",
      message: "Mapping service is currently unavailable",
      plan: null
    });
  }
});

// Confirm a pending trip
router.post("/:planId/confirm", async (req, res) => {
  try {
    const trip = await pendingPlanService.confirmPendingPlan(
      getUserId(),
      req.params.planId
    );

    if (!trip) {
      return res.status(404).json({
        message: "Pending plan not found or expired"
      });
    }

    res.status(200).json(trip);
  } catch {
    res.status(500).json({
      message: "Failed to confirm trip"
    });
  }
});

// Delete a conversation session
router.delete("/sessions/:sessionId", async (req, res) => {
  const { sessionId } = req.params;

  if (!isValidId(sessionId)) {
    return res.status(400).json({
      message: "Invalid session ID"
    });
  }

  try {
    const deleted = await sessionService.removeSession(getUserId(), sessionId);

    if (!deleted) {
      return res.status(404).json({
        message: "Session not found"
      });
    }

    res.status(200).json({
      message: "Session deleted successfully"
    });
  } catch {
    res.status(500).json({
      message: "Failed to delete session"
    });
  }
});

// Cancel a pending trip
router.delete("/:planId", (req, res) => {
  try {
    const cancelled = pendingPlanService.cancelPendingPlan(
      getUserId(),
      req.params.planId
    );

    if (!cancelled) {
      return res.status(404).json({
        message: "Pending plan not found or expired"
      });
    }

    res.status(200).json({
      message: "Pending plan cancelled successfully"
    });
  } catch {
    res.status(500).json({
      message: "Failed to cancel plan"
    });
  }
});

export default router;