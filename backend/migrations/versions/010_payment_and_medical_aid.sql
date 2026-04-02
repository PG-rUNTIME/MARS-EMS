-- migrations/versions/010_payment_and_medical_aid.sql
-- Description: Add medical_aid_providers table + payment/caller fields to incidents
-- Date: 2026-04-01

BEGIN;

-- Medical Aid Providers master list
CREATE TABLE IF NOT EXISTS medical_aid_providers (
    id          VARCHAR(20) PRIMARY KEY,
    name        VARCHAR(255) NOT NULL UNIQUE,
    active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_medical_aid_providers_active ON medical_aid_providers (active);

-- Seed Zimbabwe medical aid societies
INSERT INTO medical_aid_providers (id, name, active) VALUES
    ('MAP001', 'CIMAS',                                         TRUE),
    ('MAP002', 'PSMAS (Premier Service Medical Aid Society)',   TRUE),
    ('MAP003', 'MASCA (Medical Aid Society of Central Africa)', TRUE),
    ('MAP004', 'Generation Health',                             TRUE),
    ('MAP005', 'First Mutual Health',                           TRUE),
    ('MAP006', 'Fidelity Health',                               TRUE),
    ('MAP007', 'Corporate 24',                                  TRUE),
    ('MAP008', 'BonVie Medical Aid',                            TRUE),
    ('MAP009', 'Emerald Medical Aid',                           TRUE),
    ('MAP010', 'Alliance Health',                               TRUE),
    ('MAP011', 'Savelife Medical Aid',                          TRUE),
    ('MAP012', 'Liberty Health',                                TRUE),
    ('MAP013', 'AGRIMED (Agricultural Medical Aid)',            TRUE),
    ('MAP014', 'ZIMNAT Medical Aid',                            TRUE),
    ('MAP015', 'Blankets Mine Medical Aid',                     TRUE)
ON CONFLICT (id) DO NOTHING;

-- Add payment and caller fields to incidents
ALTER TABLE incidents
    ADD COLUMN IF NOT EXISTS payment_method              VARCHAR(30)  DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS medical_aid_provider_id     VARCHAR(20)  REFERENCES medical_aid_providers(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS medical_aid_membership      VARCHAR(100) DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS caller_anonymous            BOOLEAN      NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS caller_phone_unavailable_reason VARCHAR(255) DEFAULT NULL;

COMMIT;
