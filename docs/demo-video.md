# 3-minute MyCureSync video script: Save and Return

Purpose: a timed 3-minute walkthrough of the MyCureSync product, from the problem to a saved visit and a return to the updated patient view.

Setup

- Run `npm run db:reset` (or `npm run seed` on an already-reset database), then with the app running run `npm run memory:sync`.
- Seed login lists are in `src/data/seed/credentials/patients.csv` (password `Patient@2026`) and `src/data/seed/credentials/doctors.csv` (password `Doctor@2026`).
- Sign in as Sohini Chatterjee with her email from `src/data/seed/credentials/patients.csv`; her seeded patient id is `PAT-31E7EE2F`.
- Use a desktop viewport for the main flow. On a phone, the sidebar becomes a top menu bar; opening it pushes the page down.

Video script

| Time | On screen | Narration |
|---|---|---|
| 0:00–0:08 | MyCureSync logo and tagline: "A patient record that travels with the patient." | "MyCureSync moves one patient record across hospitals, so every doctor starts with the same history." |
| 0:08–0:30 | A paper-file collage shows the same patient split across two hospitals. | "Paper records get lost between hospitals. MyCureSync stores the record in PostgreSQL and shares it only after consent." |
| 0:30–0:55 | Sign in at `/login` as Sohini with email and password. Then sign in as a seeded doctor with email and password. | "Patients sign in with email and password or Google and own their record. Doctors sign in with email and password after admin approval." |
| 0:55–1:20 | As Sohini, open `/patient/doctors` and show doctors granted and revoked. | "The patient decides which doctors can see the record, and can revoke access at any time." |
| 1:20–1:50 | As the doctor, open `/patients` → Sohini: read-only history across Northaven and Bidhannagar, allergy, CBC and follow-up data. | "Once consent is granted, the doctor sees Sohini's records across hospitals, read-only." |
| 1:50–2:10 | Back as Sohini, open `/patient/summary`: the 30-second briefing across hospitals. | "The patient's summary gives a 30-second briefing across all connected hospitals." |
| 2:10–2:30 | On `/patient`, add a visit: pick the doctor, type the hospital name, set date and reason, prescribe amoxicillin, order a CBC, submit. | "The patient enters the visit themselves, and the allergy and repeat-test alerts fire before saving." |
| 2:30–2:45 | Refresh the doctor's patient page: the new visit and its alerts are visible. | "The saved visit is immediately part of the shared record." |
| 2:45–2:55 | Ask "What do you remember?" in the patient summary and show the memory-backed answer with citations. | "Ask what the memory knows about this patient." |
| 2:55–3:00 | Show the Geniffy source for the saved visit and close with the MyCureSync logo. | "The visit is now part of the patient's memory. MyCureSync: a patient record that travels with the patient." |

Notes

- Keep the screen captures short and legible; do not read raw JSON or database rows.
- Say that the data is fictional.
- If the video needs to mention the responsive navigation, add one short beat: on a phone, the left sidebar becomes a top menu bar and opening it pushes the page down.
