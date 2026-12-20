import pool from "../config/database.ts";
import type { Trip, TripStop, CreateTrip } from "../types/trip.ts";

// Retrieve all trips for a user
export async function findTrips(userId: string) {
  const result = await pool.query<Trip>(
    `SELECT * FROM trips
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId]
  );

  return result.rows;
}

// Retrieve a specific trip
export async function findTripById(userId: string, tripId: string) {
  const result = await pool.query<Trip>(
    `SELECT * FROM trips
     WHERE user_id = $1 AND id = $2`,
    [userId, tripId]
  );

  return result.rows[0];
}

// Retrieve stops belonging to a user's trip
export async function findTripStops(userId: string, tripId: string) {
  const result = await pool.query<TripStop>(
    `SELECT trip_stops.* FROM trip_stops
     JOIN trips ON trips.id = trip_stops.trip_id
     WHERE trips.user_id = $1 AND trips.id = $2
     ORDER BY stop_order ASC`,
    [userId, tripId]
  );

  return result.rows;
}

// Delete a trip
export async function deleteTrip(userId: string, tripId: string) {
  const result = await pool.query(
    `DELETE FROM trips
     WHERE user_id = $1 AND id = $2`,
    [userId, tripId]
  );

  return (result.rowCount ?? 0) > 0;
}

// Save a trip and its stops
export async function createTrip(userId: string, trip: CreateTrip) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query<Trip>(
      `INSERT INTO trips (
        user_id, title, origin, destination,
        distance_meters, duration_seconds, idempotency_key
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (user_id, idempotency_key) DO NOTHING
      RETURNING *`,
      [
        userId,
        trip.title,
        trip.origin,
        trip.destination,
        trip.distanceMeters,
        trip.durationSeconds,
        trip.idempotencyKey
      ]
    );

    // Return the existing trip if already saved
    if (!result.rows.length) {
      const existing = await client.query<Trip>(
        `SELECT * FROM trips
         WHERE user_id = $1 AND idempotency_key = $2`,
        [userId, trip.idempotencyKey]
      );

      await client.query("COMMIT");
      return existing.rows[0];
    }

    const savedTrip = result.rows[0];

    // Save stops in order
    for (let i = 0; i < trip.stops.length; i++) {
      const stop = trip.stops[i];

      await client.query(
        `INSERT INTO trip_stops (
          trip_id, place_name, place_id,
          address, stop_order, duration_minutes
        )
        VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          savedTrip.id,
          stop.placeName,
          stop.placeId ?? null,
          stop.address,
          i + 1,
          stop.durationMinutes
        ]
      );
    }

    await client.query("COMMIT");

    return savedTrip;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
