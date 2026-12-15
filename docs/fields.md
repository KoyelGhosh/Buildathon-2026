# Fields

## Patient (seeded, fictional)

name, age, sex, summary, memory space and consented hospitals. Example: Rina Das (made up), 52.

## Hospital registration (Phase 4, planned — see `PHASES.md`)

| Field | Type | Required |
|---|---|---|
| hospital name | short text | yes |
| contact email | email, unique login identity | yes |
| password | hashed server-side (scrypt), never stored raw | yes |

The hospital stays pending (`approved=false`) until an admin approves it in `/admin`. Doctors are not part of registration: they are directory names added by the hospital later.

## Patient profile (Phase 4, planned)

Google sign-in auto-creates the patient with name + email only; the patient completes the rest on their profile page. Editable: name, age (nullable until set), sex (nullable until set), summary. Email is read-only. Seeded patients keep their seeded values.

## Visit form

The hospital comes from the signed-in hospital account. Phase 4 adds a **doctor** select (directory doctors of that hospital, quick-add allowed) — the chosen doctor is attribution on the visit, not a login — and submission creates a patient-approval request instead of saving directly (see `PHASES.md` ## Phase 4).

| Field | Type | Required |
|---|---|---|
| date | date, defaults to today, editable | yes |
| reason | short text | yes |
| diagnosis | short text | yes |
| medicine | name, dose, status (active or stopped) | no |
| allergies | comma-separated text, stored as a list | no |
| test | one test name | no |

The API also accepts an optional test `result`, but the Phase 1 form only captures the test name.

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
