export interface Preference {
  id: string;
  user_id: string;
  preference_key: string;
  preference_value: unknown;
  created_at: Date;
  updated_at: Date;
}