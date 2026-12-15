# Fields

## Patient account

Created by Google sign-in (or seeded as fictional demo data). Editable on `/patient`: name, age (nullable until set), sex (nullable until set), summary. Email is the read-only Google identity.

## Hospital registration

| Field | Type | Required |
|---|---|---|
| hospital name | short text | yes |
| contact email | email, unique login identity | yes |
| password | hashed server-side (scrypt), never stored raw | yes |

The hospital stays pending (`approved=false`) until an admin approves it in `/admin`. Doctors are not part of registration: they are directory names added by the hospital later.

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

| Field | Visit 1, Hospital A | Visit 2, Hospital B |
|---|---|---|
| date | 2026-12-01 | 2026-12-14 |
| reason | fever and cough | cough follow-up |
| diagnosis | respiratory infection | persistent cough |
| medicine | azithromycin, 500 mg daily | amoxicillin, 500 mg |
| allergies | penicillin | none added |
| test | CBC, normal | CBC, ordered |

The database seed (`db/seed.sql`) also defines VIS-003 (PAT-102, 2026-12-05, Hospital A) and VIS-004 (PAT-103, 2026-12-08, Hospital A), reconstructed in Phase 2 because their medicines/tests referenced visits that the old demo JSON never defined.

## Voice and photo

- Voice: the visit form can dictate reason and diagnosis with the browser Web Speech API in `en-IN`. The doctor checks the text before saving.
- Photo (stretch): not built. A vision model would return form fields server-side. The image would never be stored.
