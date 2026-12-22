
import * as preferenceService from "./preference.service.ts";
import type { ActivePreference } from "../types/plan.ts";

// Retrieve preferences relevant to the current request
export async function getUserMemory(userId: string, message = ""): Promise<ActivePreference[]> {
  const preferences = await preferenceService.getPreferences(userId);
  const request = message.toLowerCase();

  return preferences
    .filter(preference => {
      switch (preference.preference_key) {
        case "avoid_tolls":
        case "accessibility":
          return true;

        case "fuel_type":
          return /\b(fuel|gas|gasoline|petrol|diesel|charging|charge|refuel|electric|battery|energy|ev)\b/.test(request);

        case "usual_destination":
          return /\b(usual|regular|normally|work|university|campus|home|same|there|again)\b/.test(request);

        default:
          return false;
      }
    })
    .map(preference => ({
      key: preference.preference_key,
      value: preference.preference_value
    }));
}

// Convert relevant preferences into AI context
export function getMemoryContext(preferences: ActivePreference[]) {
  if (preferences.length === 0) {
    return "No relevant saved user preferences.";
  }

  return JSON.stringify(preferences);
}
