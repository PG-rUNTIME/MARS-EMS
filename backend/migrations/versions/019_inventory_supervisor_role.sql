-- Add inventory_supervisor to user_role enum (used by seed data and RBAC)

DO $$ BEGIN
    ALTER TYPE user_role ADD VALUE 'inventory_supervisor';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
