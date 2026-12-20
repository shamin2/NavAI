BEGIN;

-- User information
CREATE TABLE IF NOT EXISTS users (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(100) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Temporary AI sessions
CREATE TABLE IF NOT EXISTS sessions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL,
    context     JSONB NOT NULL DEFAULT '{}',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at  TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),

    CONSTRAINT fk_sessions_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Saved trips and trip history
CREATE TABLE IF NOT EXISTS trips (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL,
    title             VARCHAR(255) NOT NULL,
    origin            TEXT NOT NULL,
    destination       TEXT NOT NULL,
    distance_meters   INTEGER,
    duration_seconds  INTEGER,
    status            VARCHAR(20) NOT NULL DEFAULT 'planned',
    idempotency_key   VARCHAR(255),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_trips_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

    CONSTRAINT chk_trip_distance
        CHECK (distance_meters >= 0),

    CONSTRAINT chk_trip_duration
        CHECK (duration_seconds >= 0),

    CONSTRAINT chk_trip_status
        CHECK (status IN ('planned', 'active', 'completed', 'cancelled')),

    CONSTRAINT uq_trip_idempotency
        UNIQUE (user_id, idempotency_key)
);

-- Intermediate trip stops
CREATE TABLE IF NOT EXISTS trip_stops (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id           UUID NOT NULL,
    place_name        VARCHAR(255) NOT NULL,
    place_id          TEXT,
    address           TEXT NOT NULL,
    stop_order        INTEGER NOT NULL,
    duration_minutes  INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT fk_stops_trip
        FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,

    CONSTRAINT chk_stop_order
        CHECK (stop_order >= 1),

    CONSTRAINT chk_stop_duration
        CHECK (duration_minutes >= 0),

    CONSTRAINT uq_trip_stop_order
        UNIQUE (trip_id, stop_order)
);

-- Persistent user preferences
CREATE TABLE IF NOT EXISTS preferences (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL,
    preference_key    VARCHAR(100) NOT NULL,
    preference_value  JSONB NOT NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_preferences_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

    CONSTRAINT uq_user_preference
        UNIQUE (user_id, preference_key)
);

-- AI evaluation and performance tracking
CREATE TABLE IF NOT EXISTS evaluation_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id      UUID,
    event_type      VARCHAR(100) NOT NULL,
    model_name      VARCHAR(100),
    prompt_version  VARCHAR(50),
    success         BOOLEAN NOT NULL,
    latency_ms      INTEGER,
    error_code      VARCHAR(100),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_evaluation_session
        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE SET NULL,

    CONSTRAINT chk_evaluation_latency
        CHECK (latency_ms >= 0)
);

-- Database indexes
CREATE INDEX IF NOT EXISTS idx_trips_user_id
    ON trips(user_id);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id
    ON sessions(user_id);

CREATE INDEX IF NOT EXISTS idx_sessions_expires_at
    ON sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_evaluation_session_id
    ON evaluation_events(session_id);

COMMIT;