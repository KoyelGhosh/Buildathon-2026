-- CareThread seed data (Phase 2)
-- Run after schema.sql and initial.sql in Neon SQL Editor.
-- Seeds only the dynamic demo entities (fictional patients, doctors,
-- hospitals and clinical records). Static site copy stays in
-- src/data/config.json and is not seeded here.
-- Safe to re-run: every row uses ON CONFLICT so seeded rows are updated
-- in place and rows created later by the app are left untouched.
-- Phase 4 note: seeded hospitals intentionally have no email/password_hash
-- (they cannot log in; register a fresh hospital in the demo), and seeded
-- patients have no email. To demo a seeded patient's Google login, set that
-- patient's email to your Google account email first — the upserts below do
-- not overwrite the email column, so re-seeding keeps it.
-- Note: VIS-003 and VIS-004 are reconstructed visits. The former in-memory
-- demo data referenced them from medicines and tests (MED-003, MED-004,
-- MED-005, TST-003, TST-004) without defining them, so they are defined
-- here from those rows to satisfy the foreign keys.

INSERT INTO hospitals (id, name, code) VALUES
  ('HOSP-KOL-A', 'Demo Hospital A', 'HOSP-KOL-A'),
  ('HOSP-KOL-B', 'Demo Hospital B', 'HOSP-KOL-B')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code;

INSERT INTO doctors (id, name, email, hospital_id, department, role) VALUES
  ('DOC-001', 'Dr. Ananya Sen', 'ananya.sen@hospital-a.demo.in', 'HOSP-KOL-A', 'OPD General Medicine', 'doctor'),
  ('DOC-002', 'Dr. Rajesh Roy', 'rajesh.roy@hospital-b.demo.in', 'HOSP-KOL-B', 'OPD Respiratory Medicine', 'doctor')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  email = EXCLUDED.email,
  hospital_id = EXCLUDED.hospital_id,
  department = EXCLUDED.department,
  role = EXCLUDED.role;

INSERT INTO patients (id, name, age, sex, summary, space, created_at) VALUES
  ('PAT-101', 'Rina Das', 52, 'Female', 'Primary 3-minute demo patient · respiratory follow-up', 'patient_101', '2026-11-20'),
  ('PAT-102', 'Arnab Ghosh', 64, 'Male', 'Type 2 diabetes · hypertension follow-up', 'patient_102', '2026-11-21'),
  ('PAT-103', 'Meera Mondal', 39, 'Female', 'Sulfa allergy · post-op orthopedic check', 'patient_103', '2026-11-22')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  age = EXCLUDED.age,
  sex = EXCLUDED.sex,
  summary = EXCLUDED.summary,
  space = EXCLUDED.space,
  created_at = EXCLUDED.created_at;

INSERT INTO consents (patient_id, hospital_id, granted) VALUES
  ('PAT-101', 'HOSP-KOL-A', TRUE),
  ('PAT-101', 'HOSP-KOL-B', TRUE),
  ('PAT-102', 'HOSP-KOL-A', TRUE),
  ('PAT-102', 'HOSP-KOL-B', FALSE),
  ('PAT-103', 'HOSP-KOL-A', TRUE),
  ('PAT-103', 'HOSP-KOL-B', TRUE)
ON CONFLICT (patient_id, hospital_id) DO UPDATE SET
  granted = EXCLUDED.granted;

INSERT INTO visits (id, patient_id, hospital_id, doctor_id, date, reason, diagnosis, created_at) VALUES
  ('VIS-001', 'PAT-101', 'HOSP-KOL-A', 'DOC-001', '2026-12-01', 'fever and cough', 'respiratory infection', '2026-12-01T10:20:00.000Z'),
  ('VIS-002', 'PAT-101', 'HOSP-KOL-B', 'DOC-002', '2026-12-14', 'cough follow-up', 'persistent cough', '2026-12-14T09:05:00.000Z'),
  ('VIS-003', 'PAT-102', 'HOSP-KOL-A', 'DOC-001', '2026-12-05', 'diabetes and hypertension follow-up', 'type 2 diabetes and hypertension', '2026-12-05T09:30:00.000Z'),
  ('VIS-004', 'PAT-103', 'HOSP-KOL-A', 'DOC-001', '2026-12-08', 'post-op orthopedic check', 'healing left wrist fracture', '2026-12-08T11:00:00.000Z')
ON CONFLICT (id) DO UPDATE SET
  patient_id = EXCLUDED.patient_id,
  hospital_id = EXCLUDED.hospital_id,
  doctor_id = EXCLUDED.doctor_id,
  date = EXCLUDED.date,
  reason = EXCLUDED.reason,
  diagnosis = EXCLUDED.diagnosis,
  created_at = EXCLUDED.created_at;

INSERT INTO medicines (id, patient_id, visit_id, name, dose, status, prescribed_at, hospital_id) VALUES
  ('MED-001', 'PAT-101', 'VIS-001', 'azithromycin', '500 mg daily', 'active', '2026-12-01', 'HOSP-KOL-A'),
  ('MED-002', 'PAT-101', 'VIS-002', 'amoxicillin', '500 mg', 'active', '2026-12-14', 'HOSP-KOL-B'),
  ('MED-003', 'PAT-102', 'VIS-003', 'metformin', '500 mg twice daily', 'active', '2026-12-05', 'HOSP-KOL-A'),
  ('MED-004', 'PAT-102', 'VIS-003', 'amlodipine', '5 mg daily', 'active', '2026-12-05', 'HOSP-KOL-A'),
  ('MED-005', 'PAT-103', 'VIS-004', 'ibuprofen', '400 mg as needed', 'stopped', '2026-12-08', 'HOSP-KOL-A')
ON CONFLICT (id) DO UPDATE SET
  patient_id = EXCLUDED.patient_id,
  visit_id = EXCLUDED.visit_id,
  name = EXCLUDED.name,
  dose = EXCLUDED.dose,
  status = EXCLUDED.status,
  prescribed_at = EXCLUDED.prescribed_at,
  hospital_id = EXCLUDED.hospital_id;

INSERT INTO allergies (id, patient_id, name, severity, recorded_at, hospital_id) VALUES
  ('ALG-001', 'PAT-101', 'penicillin', 'Severe', '2026-12-01', 'HOSP-KOL-A'),
  ('ALG-002', 'PAT-103', 'sulfa', 'Moderate', '2026-12-08', 'HOSP-KOL-A')
ON CONFLICT (id) DO UPDATE SET
  patient_id = EXCLUDED.patient_id,
  name = EXCLUDED.name,
  severity = EXCLUDED.severity,
  recorded_at = EXCLUDED.recorded_at,
  hospital_id = EXCLUDED.hospital_id;

INSERT INTO tests (id, patient_id, visit_id, name, date, result, hospital_id, status) VALUES
  ('TST-001', 'PAT-101', 'VIS-001', 'CBC', '2026-12-01', 'normal', 'HOSP-KOL-A', 'completed'),
  ('TST-002', 'PAT-101', 'VIS-002', 'CBC', '2026-12-14', 'ordered', 'HOSP-KOL-B', 'ordered'),
  ('TST-003', 'PAT-102', 'VIS-003', 'HbA1c', '2026-12-05', '7.1%', 'HOSP-KOL-A', 'completed'),
  ('TST-004', 'PAT-103', 'VIS-004', 'X-ray left wrist', '2026-12-08', 'healing fracture', 'HOSP-KOL-A', 'completed')
ON CONFLICT (id) DO UPDATE SET
  patient_id = EXCLUDED.patient_id,
  visit_id = EXCLUDED.visit_id,
  name = EXCLUDED.name,
  date = EXCLUDED.date,
  result = EXCLUDED.result,
  hospital_id = EXCLUDED.hospital_id,
  status = EXCLUDED.status;
