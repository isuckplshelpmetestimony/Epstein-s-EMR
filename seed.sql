-- =============================================================================
-- seed.sql — Seed file for Therapeia EMR (Neon PostgreSQL 17)
-- Maps all mock data from the frontend App.tsx into the real database tables.
-- Safe to run multiple times (uses ON CONFLICT DO NOTHING where applicable).
-- =============================================================================

BEGIN;

-- =============================================================================
-- 1. Create the appointments table (does not exist in backend yet)
-- =============================================================================

CREATE TABLE IF NOT EXISTS appointments (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  type VARCHAR NOT NULL,          -- 'New Patient', 'Follow-up', 'Re-evaluation', 'Discharge'
  status VARCHAR DEFAULT 'scheduled',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- 2. Insert patients
--    Mock data: name (single string) → split into first_name / last_name
--    age → approximate date_of_birth (subtract age years from 2026-02-27)
--    Using explicit IDs so foreign keys link correctly.
-- =============================================================================

INSERT INTO patients (id, first_name, last_name, email, phone, date_of_birth)
VALUES
  (1,  'Elena',    'Rodriguez', NULL, NULL, '1992-02-27'),  -- age 34
  (2,  'Marcus',   'Chen',      NULL, NULL, '1998-02-27'),  -- age 28
  (3,  'Sarah',    'Jenkins',   NULL, NULL, '1981-02-27'),  -- age 45
  (4,  'Robert',   'Wilson',    NULL, NULL, '1974-02-27'),  -- age 52
  (5,  'David',    'Kim',       NULL, NULL, '1987-02-27'),  -- age 39
  (6,  'Amanda',   'Foster',    NULL, NULL, '1995-02-27'),  -- age 31
  (7,  'Jennifer', 'Lopez',     NULL, NULL, '1985-02-27'),  -- age 41
  (8,  'Michael',  'Brown',     NULL, NULL, '1968-02-27'),  -- age 58
  (9,  'Patricia', 'Davis',     NULL, NULL, '1979-02-27'),  -- age 47
  (10, 'Thomas',   'Anderson',  NULL, NULL, '1990-02-27')   -- age 36
ON CONFLICT (id) DO NOTHING;

-- Reset the sequence so future inserts get the next ID
SELECT setval('patients_id_seq', (SELECT MAX(id) FROM patients));

-- =============================================================================
-- 3. Insert patient_intake_forms
--    Mock fields: diagnosis, insurance, case, status → stored as JSONB
--    in insurance_info and intake_clinical columns.
-- =============================================================================

INSERT INTO patient_intake_forms (id, patient_id, insurance_info, intake_clinical)
VALUES
  (1,  1,  '{"provider": "Blue Cross Blue Shield", "caseNumber": "C-8821"}'::jsonb,
           '{"diagnosis": "Lumbar Radiculopathy", "patientStatus": "Active"}'::jsonb),
  (2,  2,  '{"provider": "Aetna PPO", "caseNumber": "C-9012"}'::jsonb,
           '{"diagnosis": "ACL Post-Op", "patientStatus": "Pending Evaluation"}'::jsonb),
  (3,  3,  '{"provider": "UnitedHealthcare", "caseNumber": "C-7732"}'::jsonb,
           '{"diagnosis": "Cervical Strain", "patientStatus": "Active"}'::jsonb),
  (4,  4,  '{"provider": "Cigna", "caseNumber": "C-7543"}'::jsonb,
           '{"diagnosis": "Rotator Cuff Tear", "patientStatus": "Active"}'::jsonb),
  (5,  5,  '{"provider": "Kaiser", "caseNumber": "C-8190"}'::jsonb,
           '{"diagnosis": "Lumbar Stenosis", "patientStatus": "Active"}'::jsonb),
  (6,  6,  '{"provider": "Humana", "caseNumber": "C-6632"}'::jsonb,
           '{"diagnosis": "Ankle Sprain", "patientStatus": "Active"}'::jsonb),
  (7,  7,  '{"provider": "Blue Cross", "caseNumber": "C-9015"}'::jsonb,
           '{"diagnosis": "Lower Back Pain", "patientStatus": "Pending Evaluation"}'::jsonb),
  (8,  8,  '{"provider": "Medicare", "caseNumber": "C-7012"}'::jsonb,
           '{"diagnosis": "Knee Osteoarthritis", "patientStatus": "Active"}'::jsonb),
  (9,  9,  '{"provider": "UnitedHealthcare", "caseNumber": "C-5821"}'::jsonb,
           '{"diagnosis": "Post-Surgical Rehab", "patientStatus": "Active"}'::jsonb),
  (10, 10, '{"provider": "Aetna", "caseNumber": "C-8845"}'::jsonb,
           '{"diagnosis": "Shoulder Impingement", "patientStatus": "Active"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

SELECT setval('patient_intake_forms_id_seq', (SELECT MAX(id) FROM patient_intake_forms));

-- =============================================================================
-- 4. Insert appointments
--    Maps MOCK_APPOINTMENTS from App.tsx.
--    patient_id is linked by matching patientName → patients table.
--    appointment_time stored as TIME (24-hour format).
-- =============================================================================

INSERT INTO appointments (id, patient_id, appointment_date, appointment_time, type, status)
VALUES
  -- 2026-02-26 appointments
  (1,  1,  '2026-02-26', '09:00', 'Follow-up',      'scheduled'),  -- Elena Rodriguez
  (2,  2,  '2026-02-26', '10:30', 'New Patient',     'scheduled'),  -- Marcus Chen
  (3,  3,  '2026-02-26', '11:15', 'Follow-up',       'scheduled'),  -- Sarah Jenkins
  (4,  4,  '2026-02-26', '13:45', 'Follow-up',       'scheduled'),  -- Robert Wilson
  (5,  5,  '2026-02-26', '14:00', 'Re-evaluation',   'scheduled'),  -- David Kim
  (6,  6,  '2026-02-26', '15:30', 'Discharge',       'scheduled'),  -- Amanda Foster
  (7,  7,  '2026-02-26', '08:00', 'New Patient',     'scheduled'),  -- Jennifer Lopez
  (8,  8,  '2026-02-26', '09:30', 'Re-evaluation',   'scheduled'),  -- Michael Brown
  (9,  9,  '2026-02-26', '11:00', 'Discharge',       'scheduled'),  -- Patricia Davis
  (10, 10, '2026-02-26', '12:30', 'Follow-up',       'scheduled'),  -- Thomas Anderson
  -- 2026-02-27 appointments
  (11, 1,  '2026-02-27', '14:00', 'Follow-up',       'scheduled'),  -- Elena Rodriguez
  (12, 2,  '2026-02-27', '09:00', 'New Patient',     'scheduled'),  -- Marcus Chen
  (13, 3,  '2026-02-27', '10:30', 'Follow-up',       'scheduled'),  -- Sarah Jenkins
  (14, 4,  '2026-02-27', '11:15', 'Re-evaluation',   'scheduled'),  -- Robert Wilson
  (15, 5,  '2026-02-27', '12:45', 'Follow-up',       'scheduled'),  -- David Kim
  (16, 6,  '2026-02-27', '13:30', 'Discharge',       'scheduled'),  -- Amanda Foster
  (17, 7,  '2026-02-27', '15:00', 'Follow-up',       'scheduled'),  -- Jennifer Lopez
  -- 2026-02-28 appointments
  (18, 8,  '2026-02-28', '09:30', 'Follow-up',       'scheduled')   -- Michael Brown
ON CONFLICT (id) DO NOTHING;

SELECT setval('appointments_id_seq', (SELECT MAX(id) FROM appointments));

-- =============================================================================
-- 5. Insert documents (maps mock note concept — no MOCK_NOTES array existed
--    but the UI expects past notes per patient; seed a few final notes)
--    document_type values: 'PT Daily Note', 'PT Initial Evaluation',
--                          'PT Re-evaluation', 'PT Discharge Summary'
--    content is empty JSONB for now; real content comes from the editor.
-- =============================================================================

INSERT INTO documents (id, patient_id, document_type, content, status, entry_date, created_by)
VALUES
  (1,  1,  'PT Daily Note',          '{}'::jsonb, 'final', '2026-02-20', 'Dr. Sarah Mitchell'),
  (2,  2,  'PT Initial Evaluation',  '{}'::jsonb, 'final', '2026-02-25', 'Dr. Sarah Mitchell'),
  (3,  3,  'PT Daily Note',          '{}'::jsonb, 'final', '2026-02-15', 'Dr. Sarah Mitchell'),
  (4,  4,  'PT Daily Note',          '{}'::jsonb, 'final', '2026-02-22', 'Dr. Sarah Mitchell'),
  (5,  5,  'PT Daily Note',          '{}'::jsonb, 'final', '2026-02-18', 'Dr. Sarah Mitchell'),
  (6,  6,  'PT Discharge Summary',   '{}'::jsonb, 'final', '2026-02-10', 'Dr. Sarah Mitchell'),
  (7,  7,  'PT Initial Evaluation',  '{}'::jsonb, 'draft', '2026-02-26', 'Dr. Sarah Mitchell'),
  (8,  8,  'PT Re-evaluation',       '{}'::jsonb, 'final', '2026-02-12', 'Dr. Sarah Mitchell'),
  (9,  9,  'PT Discharge Summary',   '{}'::jsonb, 'final', '2026-02-05', 'Dr. Sarah Mitchell'),
  (10, 10, 'PT Daily Note',          '{}'::jsonb, 'final', '2026-02-24', 'Dr. Sarah Mitchell')
ON CONFLICT (id) DO NOTHING;

SELECT setval('documents_id_seq', (SELECT MAX(id) FROM documents));

COMMIT;
