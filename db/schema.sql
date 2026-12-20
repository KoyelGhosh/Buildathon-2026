-- MyCureSync schema (Phase 2)
-- Run order in Neon SQL Editor: schema.sql, then initial.sql. Seed rows come
-- from src/data/seed/*.csv via `npm run seed`.
-- Ids are application-generated text (for example PAT-31E7EE2F,
-- VIS-<uuid>) to match the existing repository and API contracts exactly.
-- Safe to re-run: tables are created only when missing.

CREATE TABLE IF NOT EXISTS hospitals (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  approved BOOLEAN NOT NULL DEFAULT TRUE,
  email TEXT UNIQUE,
  password_hash TEXT
);

-- Phase 4 migration: existing databases get the approval flag (default TRUE).
ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS approved BOOLEAN NOT NULL DEFAULT TRUE;

-- Phase 4 (patient/hospital accounts): hospital login credential. Nullable
-- for pre-Phase-4 rows; seeded hospitals carry email + scrypt password_hash.
ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS email TEXT UNIQUE;
ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS password_hash TEXT;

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
  age INTEGER CHECK (age >= 0),
  sex TEXT,
  summary TEXT NOT NULL DEFAULT '',
  space TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  created_at DATE NOT NULL
);

-- Phase 4 migration: Google-created patients start without age/sex and
-- complete them on their profile page; email links the Google account.
ALTER TABLE patients ALTER COLUMN age DROP NOT NULL;
ALTER TABLE patients ALTER COLUMN sex DROP NOT NULL;
ALTER TABLE patients ADD COLUMN IF NOT EXISTS email TEXT UNIQUE;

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

-- Phase 4: patient-approved requests. kind=access grants consent on approval,
-- kind=record stores a proposed visit payload that is executed (via the normal
-- visit creation path) only when the patient approves it. Nothing in payload
-- is a clinical record until status becomes approved.
CREATE TABLE IF NOT EXISTS approval_requests (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients (id) ON DELETE CASCADE,
  hospital_id TEXT NOT NULL REFERENCES hospitals (id) ON DELETE CASCADE,
  doctor_id TEXT REFERENCES doctors (id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK (kind IN ('access', 'record')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at TIMESTAMPTZ
);

-- One pending request per patient + hospital + kind. Duplicate submissions
-- (including races) fail with a unique violation the API maps to 409.
CREATE UNIQUE INDEX IF NOT EXISTS idx_approval_requests_pending_unique
  ON approval_requests (patient_id, hospital_id, kind)
  WHERE status = 'pending';
