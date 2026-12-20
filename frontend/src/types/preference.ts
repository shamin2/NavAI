export type PreferenceKey =
  | "avoid_tolls"
  | "accessibility"
  | "fuel_type"
  | "usual_destination";

export type FuelType =
  | "gasoline"
  | "diesel"
  | "electric"
  | "hybrid";

export type PreferenceValue = boolean | string;

export interface Preference {
  id: string;
  user_id: string;
  preference_key: PreferenceKey;
  preference_value: PreferenceValue;
  created_at: string;
  updated_at: string;
}