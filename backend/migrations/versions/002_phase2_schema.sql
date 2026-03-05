-- MARS EMS — Phase 2 Schema
-- Migration 002: Crews, Assignments, GPS Tracking
-- Run via: scripts/init_db.py (runs after 001)

-- ─── Crews ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS crews (
    id                    VARCHAR(20) PRIMARY KEY,
    name                  VARCHAR(255) NOT NULL,
    role                  VARCHAR(100) NOT NULL,
    qualification         VARCHAR(255),
    status                VARCHAR(50) NOT NULL DEFAULT 'on_duty',
    phone                 VARCHAR(50),
    email                 VARCHAR(255),
    base                  VARCHAR(100),
    assigned_ambulance_id VARCHAR(20) REFERENCES ambulances(id) ON DELETE SET NULL,
    user_id               UUID REFERENCES users(id) ON DELETE SET NULL,
    tenant_id             VARCHAR(50),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crews_status ON crews(status);
CREATE INDEX IF NOT EXISTS idx_crews_tenant ON crews(tenant_id);

-- ─── Assignments ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS assignments (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    incident_id   VARCHAR(20) NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    ambulance_id  VARCHAR(20) REFERENCES ambulances(id) ON DELETE SET NULL,
    crew_ids      TEXT[] NOT NULL DEFAULT '{}',
    dispatcher_id UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_assignments_incident  ON assignments(incident_id);
CREATE INDEX IF NOT EXISTS idx_assignments_ambulance ON assignments(ambulance_id);

-- ─── GPS Tracking ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS gps_tracking (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ambulance_id VARCHAR(20) NOT NULL REFERENCES ambulances(id) ON DELETE CASCADE,
    lat          FLOAT NOT NULL,
    lng          FLOAT NOT NULL,
    speed        FLOAT,
    heading      FLOAT,
    source       VARCHAR(50) DEFAULT 'b2field',
    timestamp    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gps_ambulance_time ON gps_tracking(ambulance_id, timestamp DESC);

-- ─── Trigger: crews.updated_at ───────────────────────────────────────────────

DO $$ BEGIN
    CREATE TRIGGER trg_crews_updated_at
        BEFORE UPDATE ON crews
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
