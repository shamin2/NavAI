import { Router } from "express";
import * as preferenceService from "../services/preference.service.ts";

const router = Router();

function getUserId() {
  const userId = process.env.DEMO_USER_ID;
  if (!userId) {
    throw new Error("Demo user is not configured");
  }
  return userId;
}

// Validate preference values
function isValidPreference(key: string, value: unknown) {
  switch (key) {
    case "avoid_tolls":
    case "accessibility":
      return typeof value === "boolean";
    case "fuel_type":
      return typeof value === "string" &&
        ["gasoline", "diesel", "electric", "hybrid"].includes(value);
    case "usual_destination":
      return typeof value === "string" &&
        value.trim().length > 0 &&
        value.length <= 200;
    default:
      return false;
  }
}

// Get all preferences
router.get("/", async (req, res) => {
  const userId = getUserId();
  const preferences = await preferenceService.getPreferences(userId);
  res.status(200).json(preferences);
});

// Create or update a preference
router.put("/", async (req, res) => {
  const userId = getUserId();
  const key = req.query.key;
  const value = req.body?.value;
  if (typeof key !== "string" || !isValidPreference(key, value)) {
    res.status(400).json({ message: "Invalid preference" });
    return;
  }
  const preference = await preferenceService.savePreference(userId, key, value);
  res.status(200).json(preference);
});

// Delete a preference
router.delete("/", async (req, res) => {
  const userId = getUserId();
  const key = req.query.key;
  if (typeof key !== "string") {
    res.status(400).json({ message: "Invalid preference key" });
    return;
  }
  const deleted = await preferenceService.removePreference(userId, key);
  if (!deleted) {
    res.status(404).json({ message: "Preference not found" });
    return;
  }
  res.status(200).json({ message: "Preference deleted successfully" });
});

export default router;