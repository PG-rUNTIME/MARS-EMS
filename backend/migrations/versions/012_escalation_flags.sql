-- migrations/versions/012_escalation_flags.sql
-- Description: Add police_required + fire_required flags to incidents
-- Date: 2026-04-01

BEGIN;

ALTER TABLE incidents
    ADD COLUMN IF NOT EXISTS police_required BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS fire_required   BOOLEAN NOT NULL DEFAULT FALSE;

COMMIT;
