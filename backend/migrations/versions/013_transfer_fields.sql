-- migrations/versions/013_transfer_fields.sql
-- Description: Add transfer workflow fields to incidents
-- Date: 2026-04-01

BEGIN;

ALTER TABLE incidents
    ADD COLUMN IF NOT EXISTS incident_category       VARCHAR(20) NOT NULL DEFAULT 'emergency',
    ADD COLUMN IF NOT EXISTS transfer_from_hospital_id VARCHAR(20) REFERENCES hospitals(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS transfer_to_hospital_id   VARCHAR(20) REFERENCES hospitals(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS transfer_type             VARCHAR(30),     -- straight | diagnostic | other
    ADD COLUMN IF NOT EXISTS booking_datetime          TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS booking_confirmed         BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS booking_confirmed_by      VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_incidents_category ON incidents (incident_category);

COMMIT;
