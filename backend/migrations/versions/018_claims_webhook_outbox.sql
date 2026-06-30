-- Claims lifecycle and transactional webhook outbox.
-- Idempotent because this repository's migration runner may execute files repeatedly.

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'claim_status') THEN
        CREATE TYPE claim_status AS ENUM ('draft','submitted','pending','approved','paid','disputed','rejected','cancelled');
    END IF;
END
$$;

ALTER TYPE claim_status ADD VALUE IF NOT EXISTS 'cancelled';

CREATE SEQUENCE IF NOT EXISTS claim_id_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS claims (
    id                VARCHAR(20) PRIMARY KEY,
    incident_id       VARCHAR(20) REFERENCES incidents(id) ON DELETE SET NULL,
    patient_number    INTEGER NOT NULL DEFAULT 1,
    patient_name      VARCHAR(255),
    provider          VARCHAR(30) NOT NULL DEFAULT 'health263',
    membership_number VARCHAR(100),
    amount            NUMERIC(12,2),
    currency          VARCHAR(10) NOT NULL DEFAULT 'USD',
    status            claim_status NOT NULL DEFAULT 'draft',
    submitted_date    TIMESTAMPTZ,
    submitted_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    external_ref      VARCHAR(100),
    preauth_code      VARCHAR(100),
    notes             TEXT,
    documents         VARCHAR[] NOT NULL DEFAULT '{}',
    audit_log         JSONB NOT NULL DEFAULT '[]',
    tenant_id         VARCHAR(50),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE claims ADD COLUMN IF NOT EXISTS patient_number INTEGER NOT NULL DEFAULT 1;
CREATE INDEX IF NOT EXISTS idx_claims_incident ON claims (incident_id);
CREATE INDEX IF NOT EXISTS idx_claims_tenant ON claims (tenant_id);

WITH ranked_claims AS (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY incident_id ORDER BY created_at, id) AS patient_no
    FROM claims
    WHERE incident_id IS NOT NULL
)
UPDATE claims
SET patient_number = ranked_claims.patient_no
FROM ranked_claims
WHERE claims.id = ranked_claims.id;

CREATE UNIQUE INDEX IF NOT EXISTS uq_claims_incident_patient
    ON claims (incident_id, patient_number) WHERE incident_id IS NOT NULL;

SELECT setval(
    'claim_id_seq',
    GREATEST(COALESCE(MAX(CAST(SUBSTRING(id FROM 4) AS INTEGER)), 0), 1),
    COALESCE(MAX(CAST(SUBSTRING(id FROM 4) AS INTEGER)), 0) > 0
) FROM claims WHERE id ~ '^CLM[0-9]+$';

ALTER TABLE incidents ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS closure_reason VARCHAR(500);

WITH ranked_patients AS (
    SELECT id, ROW_NUMBER() OVER (
        PARTITION BY incident_id ORDER BY patient_number, created_at, id
    ) + 1 AS normalized_number
    FROM incident_patients
)
UPDATE incident_patients
SET patient_number = ranked_patients.normalized_number
FROM ranked_patients
WHERE incident_patients.id = ranked_patients.id;

CREATE UNIQUE INDEX IF NOT EXISTS uq_incident_patients_number
    ON incident_patients (incident_id, patient_number);

CREATE TABLE IF NOT EXISTS webhook_outbox (
    event_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deduplication_key VARCHAR(255) NOT NULL UNIQUE,
    event_type        VARCHAR(50) NOT NULL,
    ticket_id         VARCHAR(20) NOT NULL,
    tenant_id         VARCHAR(50),
    payload           JSONB NOT NULL,
    status            VARCHAR(20) NOT NULL DEFAULT 'pending',
    attempt_count     INTEGER NOT NULL DEFAULT 0,
    next_attempt_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    delivered_at      TIMESTAMPTZ,
    response_status   INTEGER,
    last_error        TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_webhook_outbox_due
    ON webhook_outbox (status, next_attempt_at);
CREATE INDEX IF NOT EXISTS idx_webhook_outbox_ticket
    ON webhook_outbox (ticket_id);
