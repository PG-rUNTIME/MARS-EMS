-- Migration 014: Document Management table
-- Stores uploaded files (PDFs, images) as BYTEA with metadata for the DMS module

DO $$ BEGIN
  CREATE TYPE document_type AS ENUM (
    'call_sheet',
    'patient_care_report',
    'transfer_form',
    'assessment_form',
    'claim_form',
    'roadside_assistance',
    'inventory_form',
    'incident_report',
    'staff_document',
    'other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ocr_status AS ENUM ('pending', 'processing', 'done', 'failed', 'skipped');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS documents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title         VARCHAR(500) NOT NULL,
  document_type document_type NOT NULL DEFAULT 'other',
  file_content  BYTEA NOT NULL,
  file_name     VARCHAR(500) NOT NULL,
  mime_type     VARCHAR(100) NOT NULL,
  file_size     INTEGER NOT NULL,
  incident_id   VARCHAR(20) REFERENCES incidents(id) ON DELETE SET NULL,
  patient_name  VARCHAR(255),
  tags          TEXT[] NOT NULL DEFAULT '{}',
  notes         TEXT,
  status        VARCHAR(20) NOT NULL DEFAULT 'active',
  ocr_text      TEXT,
  ocr_status    ocr_status NOT NULL DEFAULT 'pending',
  uploaded_by   UUID REFERENCES users(id) ON DELETE SET NULL,
  tenant_id     VARCHAR(50),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_tenant     ON documents(tenant_id);
CREATE INDEX IF NOT EXISTS idx_documents_incident   ON documents(incident_id);
CREATE INDEX IF NOT EXISTS idx_documents_type       ON documents(document_type);
CREATE INDEX IF NOT EXISTS idx_documents_created    ON documents(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_ocr_status ON documents(ocr_status);
CREATE INDEX IF NOT EXISTS idx_documents_status     ON documents(status);

-- Auto-update trigger
CREATE OR REPLACE FUNCTION update_documents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_documents_updated_at ON documents;
CREATE TRIGGER trg_documents_updated_at
  BEFORE UPDATE ON documents
  FOR EACH ROW EXECUTE FUNCTION update_documents_updated_at();
