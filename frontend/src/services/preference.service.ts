import api from "./api";
import type {
  Preference,
  PreferenceKey,
  PreferenceValue
} from "../types/preference";

export async function getPreferences() {
  const response = await api.get<Preference[]>("/preferences");

  return response.data;
}

export async function savePreference(key: PreferenceKey, value: PreferenceValue) {
  const response = await api.put<Preference>(
    "/preferences",
    { value },
    { params: { key } }
  );

  return response.data;
}

export async function deletePreference(key: PreferenceKey) {
  const response = await api.delete("/preferences", {
    params: { key }
  });

  return response.data;
}