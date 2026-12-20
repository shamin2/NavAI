import pool from "../config/database.ts";
import type { Preference } from "../types/preference.ts";

export async function findPreferences(userId: string) {
  const result = await pool.query<Preference>(
    `SELECT *
     FROM preferences
     WHERE user_id = $1
     ORDER BY preference_key`,
    [userId]
  );

  return result.rows;
}

export async function upsertPreference(userId: string, key: string, value: unknown) {
  const result = await pool.query<Preference>(
    `INSERT INTO preferences (
        user_id,
        preference_key,
        preference_value
     )
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, preference_key)
     DO UPDATE SET
        preference_value = EXCLUDED.preference_value,
        updated_at = NOW()
     RETURNING *`,
    [userId, key, JSON.stringify(value)]
  );

  return result.rows[0];
}

export async function deletePreference(userId: string, key: string) {
  const result = await pool.query(
    `DELETE FROM preferences
     WHERE user_id = $1
     AND preference_key = $2`,
    [userId, key]
  );

  return (result.rowCount ?? 0) > 0;
}