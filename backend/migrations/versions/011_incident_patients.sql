-- migrations/versions/011_incident_patients.sql
-- Description: Add incident_patients table for multi-casualty incidents
-- Date: 2026-04-01

BEGIN;

CREATE TABLE IF NOT EXISTS incident_patients (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_id             VARCHAR(20) NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    patient_number          INTEGER NOT NULL DEFAULT 1,
    name                    VARCHAR(255),
    age                     INTEGER,
    gender                  VARCHAR(20),
    consciousness           VARCHAR(100),
    condition_summary       TEXT,
    vitals_notes            TEXT,
    payment_method          VARCHAR(30),
    medical_aid_provider_id VARCHAR(20) REFERENCES medical_aid_providers(id) ON DELETE SET NULL,
    medical_aid_membership  VARCHAR(100),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incident_patients_incident ON incident_patients (incident_id);

COMMIT;
