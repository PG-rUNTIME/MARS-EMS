-- Migration 003: Link real Navixy tracker IDs to ambulance records
-- Maps license plate labels from Navixy to our MARS-XX callsigns.
-- Run after 002_phase2_schema.sql

-- Update the 4 existing ambulances with their real tracker IDs
UPDATE ambulances SET b2field_tracker_id = '3463980' WHERE call_sign = 'MARS-01';
UPDATE ambulances SET b2field_tracker_id = '3464058' WHERE call_sign = 'MARS-02';
UPDATE ambulances SET b2field_tracker_id = '3464060' WHERE call_sign = 'MARS-03';
UPDATE ambulances SET b2field_tracker_id = '3464064' WHERE call_sign = 'MARS-04';

-- Insert the remaining 7 real MARS ambulances (tracked vehicles in Navixy)
INSERT INTO ambulances (id, call_sign, status, type, base, b2field_tracker_id, tenant_id, created_at, updated_at)
VALUES
  ('AMB005', 'MARS-05', 'available', 'ALS',            'Bulawayo',   '3464075', 'MARS-001', NOW(), NOW()),
  ('AMB006', 'MARS-06', 'available', 'BLS',            'Bulawayo',   '3464088', 'MARS-001', NOW(), NOW()),
  ('AMB007', 'MARS-07', 'available', 'ALS',            'Gweru',      '3464077', 'MARS-001', NOW(), NOW()),
  ('AMB008', 'MARS-08', 'available', 'BLS',            'Marondera',  '3464081', 'MARS-001', NOW(), NOW()),
  ('AMB009', 'MARS-09', 'available', 'ALS',            'Masvingo',   '3463985', 'MARS-001', NOW(), NOW()),
  ('AMB010', 'MARS-10', 'available', 'BLS',            'Mutare',     '3463991', 'MARS-001', NOW(), NOW()),
  ('AMB011', 'MARS-11', 'available', 'Rapid Response', 'Victoria Falls', '3463989', 'MARS-001', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET b2field_tracker_id = EXCLUDED.b2field_tracker_id;
