-- MARS EMS — Initial Schema
-- Migration 001: Core tables for dispatch module MVP
-- Run via: scripts/init_db.py

-- ─── Extensions ──────────────────────────────────────────────────────────────

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- ─── Enums ───────────────────────────────────────────────────────────────────

DO $$ BEGIN
    CREATE TYPE user_role AS ENUM (
        'platform_admin', 'admin', 'inventory', 'claims',
        'claims_supervisor', 'dispatcher', 'driver'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE incident_status AS ENUM (
        'incoming', 'dispatched', 'en_route', 'on_scene',
        'transporting', 'at_hospital', 'completed', 'cancelled'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE incident_priority AS ENUM ('low', 'medium', 'urgent', 'high', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE ambulance_status AS ENUM (
        'available', 'dispatched', 'on_scene', 'transporting', 'out_of_service'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE ambulance_type AS ENUM ('ALS', 'BLS', 'Critical Care', 'Rapid Response');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─── Users ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(255) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    name            VARCHAR(255) NOT NULL,
    role            user_role NOT NULL,
    tenant_id       VARCHAR(50),
    tenant_name     VARCHAR(255),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email    ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_tenant   ON users(tenant_id);

-- ─── Ambulances ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS ambulances (
    id                  VARCHAR(20) PRIMARY KEY,   -- e.g. AMB001
    call_sign           VARCHAR(20) UNIQUE NOT NULL, -- e.g. MARS-01
    status              ambulance_status NOT NULL DEFAULT 'available',
    type                ambulance_type NOT NULL,
    base                VARCHAR(100) NOT NULL,
    location_lat        FLOAT,
    location_lng        FLOAT,
    crew                TEXT[] NOT NULL DEFAULT '{}',
    last_maintenance    VARCHAR(20),
    b2field_tracker_id  VARCHAR(50),
    tenant_id           VARCHAR(50),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ambulances_status  ON ambulances(status);
CREATE INDEX IF NOT EXISTS idx_ambulances_tenant  ON ambulances(tenant_id);

-- ─── Incidents ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS incidents (
    id                    VARCHAR(20) PRIMARY KEY,  -- e.g. INC001
    call_time             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status                incident_status NOT NULL DEFAULT 'incoming',
    priority              incident_priority NOT NULL DEFAULT 'medium',
    type                  VARCHAR(100) NOT NULL,
    location_lat          FLOAT,
    location_lng          FLOAT,
    location_address      VARCHAR(500) NOT NULL DEFAULT '',
    patient_name          VARCHAR(255),
    patient_age           INTEGER,
    patient_gender        VARCHAR(20),
    patient_membership    VARCHAR(100),
    assigned_ambulance_id VARCHAR(20) REFERENCES ambulances(id) ON DELETE SET NULL,
    crew                  TEXT[] NOT NULL DEFAULT '{}',
    description           TEXT NOT NULL DEFAULT '',
    notes                 TEXT NOT NULL DEFAULT '',
    timeline              JSONB NOT NULL DEFAULT '[]',
    patient_care_report   JSONB,
    caller_name           VARCHAR(255),
    caller_phone          VARCHAR(50),
    tenant_id             VARCHAR(50),
    created_by            UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incidents_status    ON incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_call_time ON incidents(call_time DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_tenant    ON incidents(tenant_id);

-- ─── Auto-update updated_at ──────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
    CREATE TRIGGER trg_ambulances_updated_at
        BEFORE UPDATE ON ambulances
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TRIGGER trg_incidents_updated_at
        BEFORE UPDATE ON incidents
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
