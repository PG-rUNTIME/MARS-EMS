-- migrations/versions/008_id_sequences.sql
-- Description: Add PostgreSQL sequences for race-condition-safe ID generation
--   incident_id_seq → used by POST /api/v1/incidents  (replaces SELECT MAX)
--   crew_id_seq     → used by POST /api/v1/crews       (replaces uuid4 truncation)
-- Date: 2026-03-03

BEGIN;

-- Incident ID sequence
-- Starts at the next value after the highest existing INC### ID to avoid collisions
CREATE SEQUENCE IF NOT EXISTS incident_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

-- Advance the sequence past any existing seed data
DO $$
DECLARE
    max_seq INT;
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTR(id, 4) AS INTEGER)), 0)
      INTO max_seq
      FROM incidents
     WHERE id ~ '^INC[0-9]+$';

    IF max_seq > 0 THEN
        PERFORM setval('incident_id_seq', max_seq);
    END IF;
END;
$$;

-- Crew ID sequence
CREATE SEQUENCE IF NOT EXISTS crew_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

-- Advance past existing seed data (crew IDs are like U002, U006, etc.)
DO $$
DECLARE
    max_seq INT;
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTR(id, 2) AS INTEGER)), 0)
      INTO max_seq
      FROM crews
     WHERE id ~ '^U[0-9]+$';

    IF max_seq > 0 THEN
        PERFORM setval('crew_id_seq', max_seq);
    END IF;
END;
$$;

COMMIT;
