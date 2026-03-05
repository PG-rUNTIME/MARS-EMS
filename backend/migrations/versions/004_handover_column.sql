-- MARS EMS: Add handover JSONB column to incidents table
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS handover JSONB;
