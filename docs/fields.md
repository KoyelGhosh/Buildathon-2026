# Fields

## Patient (seeded, fictional)
name, age, consented hospitals. Example: Rina Das (made up), 52.

## Visit form
The hospital comes from the login.

| Field | Type | Required |
|---|---|---|
| date | date, defaults to today, editable | yes |
| reason | short text | yes |
| diagnosis | short text | yes |
| medicines | name, dose, status (active or stopped) | no |
| allergies | list of text | no |
| tests | name, date, result | no |

## Demo data
| Field | Visit 1, Hospital A | Visit 2, Hospital B |
|---|---|---|
| date | 2026-12-01 | 2026-12-14 |
| reason | fever and cough | cough follow-up |
| diagnosis | respiratory infection | persistent cough |
| medicines | azithromycin, 500 mg daily | amoxicillin, 500 mg |
| allergies | penicillin | none added |
| tests | CBC, normal | CBC, ordered |

## Voice and photo
Both only fill the form. The doctor checks it and saves.
- Voice: browser Web Speech API dictation into text fields.
- Photo (stretch): a vision model returns the form fields. Needs an extra server-side key. Do not store the image.
