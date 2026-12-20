import * as preferenceService from "./preference.service.ts";
import type { ActivePreference } from "../types/plan.ts";

// Retrieve saved preferences
export async function getUserMemory(userId: string): Promise<ActivePreference[]> {
  const preferences = await preferenceService.getPreferences(userId);
  return preferences.map(preference => ({
    key: preference.preference_key,
    value: preference.preference_value
  }));
}

// Convert preferences into AI context
export function getMemoryContext(preferences: ActivePreference[]) {
  if (preferences.length === 0) {
    return "No saved user preferences.";
  }

  return JSON.stringify(preferences);
}