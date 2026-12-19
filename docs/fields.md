# Fields

## Patient account

Created by Google sign-in (or seeded as fictional demo data). Editable on `/patient`: name, age (nullable until set), sex (nullable until set), summary. Email is the read-only Google identity (seeded patients carry fictional `@example.com` addresses).

## Hospital registration

| Field | Type | Required |
|---|---|---|
| hospital name | short text | yes |
| contact email | email, unique login identity | yes |
| password | hashed server-side (scrypt), never stored raw | yes |

The hospital stays pending (`approved=false`) until an admin approves it in `/admin`. Registered hospitals store only the scrypt `password_hash`; the fictional seeded hospitals keep their raw demo password beside the scrypt hash in `src/data/seed/hospitals.csv` so the loader can verify the hash. Doctors are not part of registration: they are directory names added by the hospital later.

## Approval request

| Field | Type | Notes |
|---|---|---|
| patient | FK | the signed-in patient decides it |
| hospital | FK | the hospital that asked |
| doctor | FK, nullable | attribution (access requests use the session doctor only for admin sessions) |
| kind | `access` or `record` | access grants consent; record executes a stored visit |
| status | `pending`, `approved` or `rejected` | one pending request per patient + hospital + kind |
| payload | JSONB | for `record`, the validated visit form payload; empty for `access` |
| createdAt / decidedAt | timestamps | decision time set by the patient's approve/reject |

Approving `access` writes `consents`; approving `record` runs the normal visit creation path (visit + medicine + allergies + test) and grants consent if missing. Rejecting writes nothing.

## Visit form

The hospital comes from the signed-in hospital account. A **doctor** select lists that hospital's directory doctors; the chosen doctor is attribution on the visit, not a login. Submission creates a patient-approval request instead of saving directly.

| Field | Type | Required |
|---|---|---|
| doctor | directory doctor of the signed-in hospital | yes |
| date | date, defaults to today, editable | yes |
| reason | short text | yes |
| diagnosis | short text | yes |
| medicine | name, dose, status (active or stopped) | no |
| allergies | comma-separated text, stored as a list | no |
| test | one test name | no |

The API also accepts an optional test `result`, but the form only captures the test name.

## Demo data

Featured patient: **Sohini Chatterjee** (`PAT-31E7EE2F`), age 46, Female, severe penicillin allergy recorded at Northaven Multispeciality Hospital.

| Field | Northaven, 2026-08-22 | Northaven, 2026-12-01 | Bidhannagar, 2026-12-14 |
|---|---|---|---|
| reason | tiredness and routine health check | fever and cough for four days | cough follow-up |
| diagnosis | mild iron deficiency anaemia | acute viral respiratory infection | persistent post-viral cough |
| medicine | ferrous ascorbate 100 mg once daily (stopped) | azithromycin 500 mg once daily for 3 days (stopped) | amoxicillin 500 mg twice daily (active), montelukast 10 mg at night (active) |
| allergies | none added | penicillin (Severe) | none added |
| test | CBC, Hb 11.2 g/dL | CBC, normal | CBC, ordered |

## CSV seed

`src/data/seed/` is the permanent, hand-edited seed source: `hospitals.csv`, `doctors.csv`, `patients.csv`, `consents.csv`, `visits.csv`, `medicines.csv`, `allergies.csv`, `tests.csv` and `approval_requests.csv`. It holds 3 hospitals, 6 doctors, 8 patients, 16 consents, 19 visits, 25 medicines, 4 allergies, 23 tests and 7 approval requests (2 pending access, 1 approved access, 1 rejected access, 1 pending record, 1 approved record, 1 rejected record).

- Rows link by id (`HOSP-<uuid>`, `DOC-<uuid>`, `PAT-<8 uppercase hex>`, `VIS/MED/ALG/TST/REQ-<uuid>`). IDs and clinical dates use their stored text formats, so values can be copied straight between files.
- `hospitals.csv` holds the raw fictional login password beside the encoded scrypt `password_hash`; the loader verifies they match before storing only the hash. Patient `space` is not a CSV column: the loader derives `patient_<first 8 PAT hex, lowercase>`.
- `scripts/db-run.mjs` validates headers, unique ids, id formats, foreign-key and patient/hospital/doctor consistency, consent coverage for visits, approval request status/payload rules, and cross-links between medicines/tests and consented visits before upserting. `npm run seed` upserts by id; `npm run db:reset` drops tables, re-applies schema/indexes and reloads the CSVs.

## Voice and photo

- Voice: the visit form and ask box have an `EN` / `বাংলা` toggle using the browser Web Speech API (`en-IN` / `bn-IN`); text is filled verbatim with no translation. The doctor checks the text before saving.
- Photo (stretch): not built. A vision model would return form fields server-side. The image would never be stored.
