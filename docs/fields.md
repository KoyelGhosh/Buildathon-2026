# Fields

## Patient account

Created by Google sign-in (or seeded as fictional demo data). Patients sign in at `/login` with the **email + password** stored on their `patients` row (`patients.email` / `patients.password_hash`, scrypt-hashed like doctors), or with Google when OAuth is configured. Google-created patients start with no password and sign in with Google. Seeded patients in `src/data/seed/patients.csv` all use the demo password `Patient@2026`, so you can sign in as any seeded patient to test multiple accounts.

Editable on `/patient`: name, age (nullable until set), sex (nullable until set), summary. Email is the login identity (seeded patients carry `@example.com` addresses except the owner-linked Sohini row). Patients can also choose which doctors may see their record on `/patient/doctors` (grant/revoke per doctor).

## Doctor registration and login

Doctors are the only staff accounts. They self-register at `/register` and sign in with email + password at `/login`.

| Field | Type | Required |
|---|---|---|
| name | short text | yes |
| email | email, unique login identity | yes |
| department | short text | yes |
| password | hashed server-side (scrypt), never stored raw | yes |

The doctor stays pending (`approved=false`, `/pending`, `403 PENDING_APPROVAL`) until an admin approves or rejects them in `/admin` → Doctors. Registered doctors store only the scrypt `password_hash`; the fictional seeded doctors keep their raw demo password beside the scrypt hash in `src/data/seed/doctors.csv` so the loader can verify the hash. Admin-created doctors can set `role` (`doctor` or `admin`) and `approved` directly.

Doctors are read-only viewers: a doctor can see only patients whose consent (`consents(patient_id, doctor_id, granted)`) is currently granted to them, and every doctor API returns `403 FORBIDDEN_CONSENT` otherwise. Doctors cannot create, edit or delete clinical records.

## Consent

`consents` links a patient to a doctor (`patient_id`, `doctor_id`, `granted`). The patient grants or revokes each doctor from `/patient/doctors`; the dev-only admin can also edit consents from `/admin` → Consents. Revoking takes effect immediately on the next request.

## Visit form

Patients enter every visit themselves on `/patient`. `hospitalName` is a free-text field on the visit — there is no hospital table, account or picker. `doctorId` picks an approved doctor from the directory (attribution on the visit). Submitting inserts the visit directly into PostgreSQL and saves/re-adds its Geniffy source; there is no approval request workflow.

| Field | Type | Required |
|---|---|---|
| doctor | approved doctor from the directory | yes |
| hospital name | free text (for example `Northaven Multispeciality Hospital`) | yes |
| date | date, defaults to today, editable | yes |
| reason | short text | yes |
| diagnosis | short text | yes |
| medicine | name, dose, status (active or stopped) | no |
| allergies | comma-separated text, stored as a list | no |
| test | one test name | no |

The API also accepts an optional test `result`; the visit form only captures the test name. Medicines, allergies and tests carry no hospital field — only the visit carries `hospitalName`.

## Demo data

Featured patient: **Sohini Chatterjee** (`PAT-31E7EE2F`), age 46, Female, severe penicillin allergy recorded on 2026-12-01.

| Field | Northaven, 2026-08-22 | Northaven, 2026-12-01 | Bidhannagar, 2026-12-14 |
|---|---|---|---|
| doctor | Dr. Madhumita Roy | Dr. Madhumita Roy | Dr. Arindam Basu (Pulmonology) |
| reason | tiredness and routine health check | fever and cough for four days | cough follow-up |
| diagnosis | mild iron deficiency anaemia | acute viral respiratory infection | persistent post-viral cough |
| medicine | ferrous ascorbate 100 mg once daily (stopped) | azithromycin 500 mg once daily for 3 days (stopped) | amoxicillin 500 mg twice daily (active), montelukast 10 mg at night (active) |
| allergies | none added | penicillin (Severe) | none added |
| test | CBC, Hb 11.2 g/dL | CBC, normal | CBC, ordered |

## CSV seed

`src/data/seed/` is the permanent, hand-edited seed source: `doctors.csv`, `patients.csv`, `consents.csv`, `visits.csv`, `medicines.csv`, `allergies.csv` and `tests.csv`. It holds 6 doctors, 8 patients, 32 consents (including explicit `granted=false` rows), 19 visits, 25 medicines, 4 allergies and 23 tests.

- Rows link by id (`DOC-<uuid>`, `PAT-<8 uppercase hex>`, `VIS/MED/ALG/TST-<uuid>`). IDs and clinical dates use their stored text formats, so values can be copied straight between files.
- `doctors.csv` and `patients.csv` hold the raw fictional login password beside the encoded scrypt `password_hash`; the loader verifies they match before storing only the hash. Patient `space` is not a CSV column: the loader derives `patient_<first 8 PAT hex, lowercase>`. Every seeded doctor and patient uses a fictional demo password (`Doctor@2026` and `Patient@2026`). `src/data/seed/credentials/patients.csv` and `src/data/seed/credentials/doctors.csv` mirror the logins as `email,password` only, for quick manual sign-in.
- `visits.csv` carries `doctor_id` and free-text `hospital_name`; medicines, allergies and tests carry no hospital column.
- `scripts/db-run.mjs` validates headers, unique ids, id formats, foreign-key and patient/doctor consistency, visit doctor approval, consent coverage for visits, and cross-links between medicines/tests and visits before upserting. `npm run seed` upserts by id; `npm run db:reset` drops tables, re-applies schema/indexes and reloads the CSVs.

## Voice and photo

- Voice: the visit form and ask box have an `EN` / `বাংলা` toggle using the browser Web Speech API (`en-IN` / `bn-IN`); text is filled verbatim with no translation. The patient checks the text before saving.
- Photo (stretch): not built. A vision model would return form fields server-side. The image would never be stored.
