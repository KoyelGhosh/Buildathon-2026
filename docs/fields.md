# Fields

## Patient (seeded, fictional)

name, age, sex, summary, memory space and consented hospitals. Example: Rina Das (made up), 52.

## Visit form

The hospital comes from the signed-in doctor.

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

## Voice and photo

- Voice: the visit form can dictate reason and diagnosis with the browser Web Speech API in `en-IN`. The doctor checks the text before saving.
- Photo (stretch): not built. A vision model would return form fields server-side. The image would never be stored.
