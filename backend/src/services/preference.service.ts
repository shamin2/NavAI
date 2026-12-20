import * as preferenceRepository from "../repositories/preference.repository.ts";

export function getPreferences(userId: string) {
  return preferenceRepository.findPreferences(userId);
}

export function savePreference(userId: string, key: string, value: unknown) {
  return preferenceRepository.upsertPreference(userId, key, value);
}

export function removePreference(userId: string, key: string) {
  return preferenceRepository.deletePreference(userId, key);
}