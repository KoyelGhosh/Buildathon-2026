-- MyCureSync schema (v5: patient-owned record, doctors read-only)
-- Run order in Neon SQL Editor: schema.sql, then initial.sql. Seed rows come
-- from src/data/seed/*.csv via `npm run seed`.
-- Ids are application-generated text (for example PAT-31E7EE2F,
-- VIS-<uuid>) to match the repository and API contracts exactly.
-- v5 removes the hospital entity and the approval_requests workflow: patients
-- enter every record themselves, and the hospital is only a free-text field on
-- a visit/prescription. Doctors are email+password accounts approved by an
-- administrator and can only view patients who selected them.
-- Safe to re-run: tables are created only when missing.

-- Remove legacy v4 tables when reusing an old database.
DROP TABLE IF EXISTS approval_requests CASCADE;
DROP TABLE IF EXISTS hospitals CASCADE;

CREATE TABLE IF NOT EXISTS doctors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  department TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'doctor' CHECK (role <> ''),
  approved BOOLEAN NOT NULL DEFAULT FALSE
);

-- v5 migration: doctors hold their own login and approval flag; a doctor is no
-- longer tied to a hospital.
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS approved BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE doctors DROP COLUMN IF EXISTS hospital_id;

CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  age INTEGER CHECK (age >= 0),
  sex TEXT,
  summary TEXT NOT NULL DEFAULT '',
  space TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  password_hash TEXT,
  created_at DATE NOT NULL
);

-- Patient email + password login (seeded from patients.csv); Google-created
-- patients start without a password_hash.
ALTER TABLE patients ADD COLUMN IF NOT EXISTS password_hash TEXT;

CREATE TABLE IF NOT EXISTS consents (
  patient_id TEXT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
  doctor_id TEXT NOT NULL REFERENCES doctors (id) ON DELETE CASCADE,
  granted BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (patient_id, doctor_id)
);

-- v5 migration: consents now link a patient to a doctor instead of a hospital.
ALTER TABLE consents DROP COLUMN IF EXISTS hospital_id;
ALTER TABLE consents ADD COLUMN IF NOT EXISTS doctor_id TEXT REFERENCES doctors (id) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
  doctor_id TEXT NOT NULL REFERENCES doctors (id),
  hospital_name TEXT NOT NULL DEFAULT '',
  date DATE NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  diagnosis TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- v5 migration: the hospital is a free-text input on the prescription/visit.
ALTER TABLE visits DROP COLUMN IF EXISTS hospital_id;
ALTER TABLE visits ADD COLUMN IF NOT EXISTS hospital_name TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS medicines (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
  visit_id TEXT NOT NULL REFERENCES visits (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  dose TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('active', 'stopped')),
  prescribed_at DATE NOT NULL
);

ALTER TABLE medicines DROP COLUMN IF EXISTS hospital_id;

CREATE TABLE IF NOT EXISTS allergies (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT '',
  recorded_at DATE NOT NULL
);

ALTER TABLE allergies DROP COLUMN IF EXISTS hospital_id;

CREATE TABLE IF NOT EXISTS tests (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
  visit_id TEXT NOT NULL REFERENCES visits (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  date DATE NOT NULL,
  result TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ordered'
);

ALTER TABLE tests DROP COLUMN IF EXISTS hospital_id;
