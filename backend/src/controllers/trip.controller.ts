import { Router } from "express";
import * as tripService from "../services/trip.service.ts";

const router = Router();

// Retrieve the demo user
function getUserId() {
  const userId = process.env.DEMO_USER_ID;

  if (!userId) {
    throw new Error("Demo user is not configured");
  }

  return userId;
}

// Validate UUID
function isValidId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

// Retrieve trip history
router.get("/", async (req, res) => {
  try {
    const trips = await tripService.getTrips(getUserId());
    res.status(200).json(trips);
  } catch {
    res.status(500).json({ message: "Failed to retrieve trips" });
  }
});

// Retrieve a specific trip
router.get("/:id", async (req, res) => {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({ message: "Invalid trip ID" });
  }

  try {
    const trip = await tripService.getTrip(getUserId(), id);

    if (!trip) {
      return res.status(404).json({ message: "Trip not found" });
    }

    res.status(200).json(trip);
  } catch {
    res.status(500).json({ message: "Failed to retrieve trip" });
  }
});

// Delete a trip
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  if (!isValidId(id)) {
    return res.status(400).json({ message: "Invalid trip ID" });
  }

  try {
    const deleted = await tripService.removeTrip(getUserId(), id);

    if (!deleted) {
      return res.status(404).json({ message: "Trip not found" });
    }

    res.status(200).json({ message: "Trip deleted successfully" });
  } catch {
    res.status(500).json({ message: "Failed to delete trip" });
  }
});

export default router;