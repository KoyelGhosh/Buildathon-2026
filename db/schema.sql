-- CareThread schema (Phase 2)
-- Run order in Neon SQL Editor: schema.sql, then initial.sql, then seed.sql
-- Ids are application-generated text (for example PAT-101, VIS-001) to match
-- the existing repository and API contracts exactly.
-- Safe to re-run: tables are created only when missing.

CREATE TABLE IF NOT EXISTS hospitals (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  approved BOOLEAN NOT NULL DEFAULT TRUE
);

-- Phase 4 migration: existing databases get the approval flag (default TRUE).
ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS approved BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS doctors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  hospital_id TEXT NOT NULL REFERENCES hospitals (id),
  department TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'doctor' CHECK (role <> '')
);

CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 0),
  sex TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  space TEXT NOT NULL UNIQUE,
  created_at DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS consents (
  patient_id TEXT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
  hospital_id TEXT NOT NULL REFERENCES hospitals (id) ON DELETE CASCADE,
  granted BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (patient_id, hospital_id)
);

CREATE TABLE IF NOT EXISTS visits (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
  hospital_id TEXT NOT NULL REFERENCES hospitals (id),
  doctor_id TEXT NOT NULL REFERENCES doctors (id),
  date DATE NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  diagnosis TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS medicines (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
  visit_id TEXT NOT NULL REFERENCES visits (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  dose TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('active', 'stopped')),
  prescribed_at DATE NOT NULL,
  hospital_id TEXT NOT NULL REFERENCES hospitals (id)
);

CREATE TABLE IF NOT EXISTS allergies (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT '',
  recorded_at DATE NOT NULL,
  hospital_id TEXT NOT NULL REFERENCES hospitals (id)
);

CREATE TABLE IF NOT EXISTS tests (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
  visit_id TEXT NOT NULL REFERENCES visits (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  date DATE NOT NULL,
  result TEXT NOT NULL DEFAULT '',
  hospital_id TEXT NOT NULL REFERENCES hospitals (id),
  status TEXT NOT NULL DEFAULT 'ordered'
);
