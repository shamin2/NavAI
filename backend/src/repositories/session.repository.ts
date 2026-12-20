import pool from "../config/database.ts";

export interface SessionContext {
  messages: string[];
}

interface Session {
  id: string;
  user_id: string;
  context: SessionContext;
  created_at: Date;
  expires_at: Date;
}

// Create a temporary conversation session
export async function createSession(userId: string) {
  const result = await pool.query<Session>(
    `INSERT INTO sessions (user_id, context)
     VALUES ($1, $2)
     RETURNING *`,
    [userId, JSON.stringify({ messages: [] })]
  );

  return result.rows[0];
}

// Retrieve an active session
export async function findSession(userId: string, sessionId: string) {
  const result = await pool.query<Session>(
    `SELECT * FROM sessions
     WHERE user_id = $1 AND id = $2
     AND expires_at > NOW()`,
    [userId, sessionId]
  );

  return result.rows[0];
}

// Update conversation context
export async function updateSession(userId: string, sessionId: string, context: SessionContext) {
  await pool.query(
    `UPDATE sessions
     SET context = $3
     WHERE user_id = $1 AND id = $2
     AND expires_at > NOW()`,
    [userId, sessionId, JSON.stringify(context)]
  );
}

// Delete a conversation session
export async function deleteSession(userId: string, sessionId: string) {
  const result = await pool.query(
    `DELETE FROM sessions
     WHERE user_id = $1 AND id = $2`,
    [userId, sessionId]
  );

  return (result.rowCount ?? 0) > 0;
}

// Remove expired sessions
export async function deleteExpiredSessions() {
  await pool.query(
    "DELETE FROM sessions WHERE expires_at <= NOW()"
  );
}