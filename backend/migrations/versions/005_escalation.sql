-- MARS EMS: Escalation table
CREATE TABLE IF NOT EXISTS escalations (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    incident_id   VARCHAR(20) NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    escalated_to  VARCHAR(100) NOT NULL,   -- 'supervisor' | 'police' | 'fire'
    contact       VARCHAR(100),            -- phone number / name notified
    reason        TEXT NOT NULL,
    notified_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    responded_at  TIMESTAMPTZ,
    notes         TEXT,
    created_by    UUID REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS idx_escalations_incident ON escalations(incident_id);
