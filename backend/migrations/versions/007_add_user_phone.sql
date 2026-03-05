-- migrations/versions/007_add_user_phone.sql
-- Description: Add phone_number to users table for escalation SMS
-- Required for: escalation_service._find_supervisor_phones()
-- Date: 2026-03-03

BEGIN;

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20);

CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone_number)
    WHERE phone_number IS NOT NULL;

COMMENT ON COLUMN users.phone_number IS 'Mobile number for SMS escalation alerts (E.164 format, e.g. +263771234567)';

COMMIT;
