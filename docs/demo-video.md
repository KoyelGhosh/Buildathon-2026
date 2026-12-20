# 3-minute MyCureSync video script: Save and Return

Purpose: a timed 3-minute walkthrough of the MyCureSync product, from the problem to a saved visit and a return to the updated patient view.

Setup

- Run `npm run seed`, then with the app running run `npm run memory:sync`.
- Sign in with the seeded Northaven hospital account: `reception@northaven.example.com` / `Northaven@2026`.
- Sign in as Sohini Chatterjee with Google; her seeded patient id is `PAT-31E7EE2F`.
- Use a desktop viewport for the main flow. On a phone, the sidebar becomes a top menu bar; opening it pushes the page down.

Video script

| Time | On screen | Narration |
|---|---|---|
| 0:00–0:08 | MyCureSync logo and tagline: "A patient record that travels with the patient." | "MyCureSync moves one patient record across hospitals, so every hospital starts with the same history." |
| 0:08–0:30 | A paper-file collage shows the same patient split across two hospitals. | "Paper records get lost between hospitals. MyCureSync stores the record in PostgreSQL and shares it only after consent." |
| 0:30–0:55 | Sign in at `/login` with the Northaven hospital account. Then sign in as Sohini with Google. | "A hospital signs in with email and password. A patient signs in with Google." |
| 0:55–1:20 | Northaven requests access to Sohini Chatterjee (`PAT-31E7EE2F`). Sohini opens `/patient/requests` and approves access. | "Northaven asks for access. Sohini approves it." |
| 1:20–1:50 | Sohini's patient profile shows visits from Northaven and Bidhannagar, including allergy, CBC and follow-up data. | "Once access is approved, the hospital can see Sohini's records: visits, allergy, CBC and follow-up notes." |
| 1:50–2:10 | The 30-second summary shows the same history from both hospitals. | "The summary gives a 30-second briefing across all connected hospitals." |
| 2:10–2:30 | In the visit form, choose an attending doctor, set a date and reason, prescribe amoxicillin, and order a CBC. Submit the form. | "Now create a new visit. Submitting it only creates a pending record request." |
| 2:30–2:45 | Switch to Sohini and approve the new visit request. Switch back to Northaven and open Sohini's profile. The new visit and its alerts are visible. | "After the patient approves the request, the visit is saved and its alerts appear." |
| 2:45–2:55 | Ask "What do you remember?" in the summary and show the memory-backed answer. | "Ask what the memory knows about this patient." |
| 2:55–3:00 | Show the Geniffy source for the saved visit and close with the MyCureSync logo. | "The visit is now part of the patient's memory. MyCureSync: a patient record that travels with the patient." |

Notes

- Keep the screen captures short and legible; do not read raw JSON or database rows.
- Say that the data is fictional.
- If the video needs to mention the responsive navigation, add one short beat: on a phone, the left sidebar becomes a top menu bar and opening it pushes the page down.
