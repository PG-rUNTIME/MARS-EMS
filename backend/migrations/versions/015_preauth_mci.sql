-- Migration 015: Pre-authorization and Multiple Casualty Incident (MCI) fields
-- Pre-auth: medical aid pre-authorization code captured at call intake
-- MCI: toggle to mark incident as multiple casualty with estimated count + triage

-- Pre-authorization fields
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS preauth_required BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS preauth_code VARCHAR(100);

-- Multiple Casualty Incident fields
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS is_mci BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS mci_estimated_count INTEGER;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS mci_triage_categories TEXT[];

-- Index for quick MCI queries (dispatchers filtering MCI incidents)
CREATE INDEX IF NOT EXISTS idx_incidents_is_mci ON incidents(is_mci) WHERE is_mci = TRUE;
