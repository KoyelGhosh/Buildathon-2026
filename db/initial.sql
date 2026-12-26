-- MyCureSync indexes and extra setup (v5)
-- Run after schema.sql in Neon SQL Editor. Seed rows come from
-- src/data/seed/*.csv via `npm run seed`.
-- Safe to re-run: every index uses IF NOT EXISTS.

CREATE INDEX IF NOT EXISTS idx_doctors_lower_email ON doctors (lower(email));

CREATE INDEX IF NOT EXISTS idx_doctors_approved ON doctors (approved);

CREATE INDEX IF NOT EXISTS idx_consents_doctor_id ON consents (doctor_id);

CREATE INDEX IF NOT EXISTS idx_visits_patient_date ON visits (patient_id, date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_visits_doctor_id ON visits (doctor_id);

CREATE INDEX IF NOT EXISTS idx_medicines_patient_id ON medicines (patient_id);

CREATE INDEX IF NOT EXISTS idx_medicines_visit_id ON medicines (visit_id);

CREATE INDEX IF NOT EXISTS idx_allergies_patient_id ON allergies (patient_id);

CREATE INDEX IF NOT EXISTS idx_tests_patient_date ON tests (patient_id, date DESC);

CREATE INDEX IF NOT EXISTS idx_tests_visit_id ON tests (visit_id);
