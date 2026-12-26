# MyCureSync: PPT context

Use this file to fill the 7-page Buildathon 2026 presentation template. The copy below is ready to place on slides. Keep the page order and headings from the template.

## Guardrails for the deck

- All patients, doctors and hospitals are fictional. The data is synthetic.
- This is a prototype, not a medical device and not a substitute for clinical judgement.
- Do not invent user research, beta sign-ups, time savings or adoption percentages. Use the demo-grounded numbers below or add your own verified numbers with a real source.
- Use the project name `MyCureSync` exactly.
- No emojis. Use the brand mark and simple SVG or line icons if needed.
- Team name is `Qubits`.
- One item still needs your input: the contact email. It is marked as a placeholder.

## Quick facts and assets

| Item | Value |
| --- | --- |
| Project | MyCureSync |
| One line | A patient-owned, consent-first health record that travels across hospitals, built for patients and OPD doctors in Kolkata. |
| Tagline | A patient record that travels with the patient. |
| Team | Koyel Ghosh, Sayantan Bharati |
| Team name | Qubits |
| Live app | https://mycuresync.vercel.app/ |
| Code | https://github.com/KoyelGhosh/Buildathon-2026 |
| Buildathon | https://www.buildathon.studio1hq.com/ |
| Geniffy | https://geniffy.com/ |
| Problem statement | PS-01: Continuity of Care Across Hospitals |
| Demo video | https://www.youtube.com/watch?v=0UvIn9dlIX0 |
| Contact email | [add contact email] |
| Logo mark | `public/logo/mycuresync-mark.svg` |
| Full logo | `public/logo/mycuresync-logo.svg` |
| Brand card | `public/og-image.png` (1200x630, emerald background) |
| Architecture diagram | `docs/architecture.png` (1400x840) |

Brand colours used in the app: emerald `#0E8F63`, deep green `#0B3D2C`, orange `#F26A1B`, blue `#2563EB`, near-black `#0F172A`, off-white `#F8FAF9`.

---

## Page 1: Cover

### Template slots

- Buildathon by: `Studio1` (Buildathon 2026)
- Team Name · Project Name: `Qubits · MyCureSync`
- Project Name: `MyCureSync`
- One line: `A patient-owned, consent-first health record that travels across hospitals, built for patients and OPD doctors in Kolkata.`
- Team Name · Member One & Member Two: `Qubits · Koyel Ghosh & Sayantan Bharati`
- Date: `December 12-26, 2026`

### Visual direction

- Full-bleed emerald `#0E8F63` background, white type.
- Place the MyCureSync mark in white on the left and the wordmark on the right, like `public/og-image.png`.
- Keep the cover clean: kicker, title, one line, team, date. No screenshots.

### Speaker note

MyCureSync is a patient-owned medical record that moves with the patient between hospitals. The patient enters the record and decides which doctors can see it.

---

## Page 2: The Problem

### Template slots

- Heading: `The Problem`
- Subheading: `What's broken today?`
- Who has the problem: `Patients in Kolkata who move between hospitals for OPD care, especially older patients and families managing multiple prescriptions across different facilities.`
- What goes wrong: `Paper files stay at the hospital that issued them. Records get lost, the same tests get repeated, and allergies or failed treatments are missed in short consultations.`
- Why it matters now: `Care is already split across multiple hospitals, but there is no shared, patient-owned record. Consent and identity can now be handled simply with email-and-password doctor accounts and patient logins, so the missing piece is the record that travels.`
- By the Numbers: `19 visits · 3 hospitals · 1 patient. In our demo, one patient's history is split across three hospitals; without a shared record, each hospital starts from zero.`
- Source: `MyCureSync seeded demo data (fictional), December 2026. Replace with a verified interview or survey stat and source if you have one.`

### Visual direction

- Three small columns or cards: Who / What goes wrong / Why now.
- Put the "By the Numbers" line in a strong callout at the bottom.
- Optional illustration: three hospital folders for the same patient.

### Speaker note

Patients do not have one record. They have fragments: a prescription here, a test report there. MyCureSync is built around one patient-owned history, with consent checked before any doctor can read it.

---

## Page 3: The Solution

### Template slots

- Heading: `The Solution`
- Meet Project Name: `Meet MyCureSync.`
- One sentence: `One patient record stays in PostgreSQL, the patient enters it and chooses which doctors can see it, and the next doctor gets a 30-second cross-hospital briefing.`
- Feature One (benefit): `Consent-first record: the patient owns and enters every visit, and a doctor sees the history only while the patient grants consent.`
- Feature Two (the thing nobody else does): `Code-decided safety plus cited memory: allergy and repeat-test alerts are computed from PostgreSQL, while Geniffy answers "What do you remember?" with the sources it used.`
- Feature Three (why it is easy to start): `Simple logins and bilingual input: email + password for patients and approved doctors, Bengali labels and EN / বাংলা voice dictation.`
- Product screenshot: `Add a screenshot of the patient summary for Sohini Chatterjee (PAT-31E7EE2F) showing the 30-second briefing and the memory answer box. A second screenshot of /patient/doctors or the read-only doctor patient view works well if there is room.`

### Visual direction

- Left: product screenshot in a browser frame with rounded corners.
- Right: three feature blocks with short labels: Consent first / Safety in code / Easy to start.
- Use `public/logo/mycuresync-mark.svg` as a small accent, not as a background watermark.

### Speaker note

The patient owns the record. The doctor gets a useful read-only history only after consent. Alerts are never guessed by a model: allergy clashes and recently repeated tests are computed in code from the exact PostgreSQL record.

---

## Page 4: How It Works

### Template slots

- Heading: `How It Works`
- Subheading: `From input to outcome.`
- Step 1: Input: `A patient signs in with email and password (or Google), enters a visit with doctor, free-text hospital, date, reason, diagnosis, medicines and tests, grants doctor access, asks questions by text or voice, exports their memory or uses "Forget me". An admin-approved doctor signs in and reads only consented patients.`
- Step 2: Your Magic: `Auth.js establishes the session and every clinical request is re-checked for identity and consent. Zod validates input. Neon PostgreSQL stores the exact record. Allergy and repeat-test alerts are computed in code from PostgreSQL. When the patient saves a visit, the facts are saved to that patient's Geniffy space, which returns briefing parts, cited answers, a memory profile and an export.`
- Step 3: Outcome: `The doctor reads a cross-hospital briefing in about 30 seconds (on the patient's summary), alerts fire before a visit is saved, and the patient controls access and erasure.`
- Built With: `Next.js 16 · React 19 · TypeScript · Neon PostgreSQL · Auth.js v5 · Geniffy · Vercel`

### Visual direction

- Use `docs/architecture.png` as the main visual.
- If the template needs a 3-step strip above the diagram, use: Input → Checked record and memory → 30-second briefing and alerts.
- Add a small footer line on the slide: `No separate LLM in the alert path. PostgreSQL is the exact record.`

### Speaker note

Two stores, two jobs. PostgreSQL is the exact clinical record and the source of every alert. Geniffy is the memory layer: one isolated space per patient, written when the patient saves a visit. A failed memory save never discards the PostgreSQL record.

---

## Page 5: Demo

### Template slots

- Heading: `Demo`
- Subheading: `See it in action.`
- Screen recording or screenshot: `Use the 3-minute walkthrough video. If a still is needed, use a frame of the patient summary or the "What do you remember?" answer with citations.`
- Live Demo: `https://mycuresync.vercel.app/`
- Code: `https://github.com/KoyelGhosh/Buildathon-2026`
- Video: `https://www.youtube.com/watch?v=0UvIn9dlIX0`

### Demo flow to show or mention

1. Sign in as Sohini Chatterjee (email in `src/data/seed/credentials/patients.csv`, password `Patient@2026`); her patient id is `PAT-31E7EE2F`. Or create a new patient with Google.
2. As Sohini, open `/patient/doctors` and grant or revoke doctors (four seeded doctors already have consent).
3. Sign in as a seeded doctor (email in `src/data/seed/credentials/doctors.csv`, password `Doctor@2026`) and open `/patients` → Sohini: read-only visits from Northaven and Bidhannagar in one record.
4. As Sohini, add a visit on `/patient`: type the hospital name, choose the doctor, prescribe amoxicillin and order a CBC. The allergy and repeat-test alerts fire before submit; the visit saves directly.
5. Open `/patient/summary` and ask "What do you remember?" to see a cited answer.
6. Use "Forget me" to remove the history from PostgreSQL and erase the patient's Geniffy space.

### Notes for the slide

- Say that all patients and doctors are fictional.
- Seeded login lists (email + password only) are in `src/data/seed/credentials/patients.csv` and `src/data/seed/credentials/doctors.csv`; all seeded patients use `Patient@2026`, all seeded doctors use `Doctor@2026`. Run `npm run db:reset` before a fresh demo.
- Google sign-in for patients also works when Google OAuth is configured.

### Visual direction

- Large live-demo URL in a pill or button.
- One screenshot or video still. Do not put credentials on the slide; keep them in the speaker notes.

---

## Page 6: Impact and What's Next

### Template slots

- Heading: `Impact and What's Next`
- Subheading: `Why it matters.`
- Metric One: `30 seconds: target time for the next doctor to read a cross-hospital briefing instead of reconstructing a paper file.`
- Metric Two: `19 visits across 3 hospitals: seeded history recallable in one patient-owned record for 8 fictional patients.`
- Metric Three: `100%: clinical reads and writes gated by session and patient consent.`
- Supporting line: `One isolated Geniffy memory space per patient. Zero alerts decided by a model.`
- Next 30 Days, item 1: `Ship a production doctor-approval path and verify Google OAuth on the deployed origin. Admin approval is currently development-only.`
- Next 30 Days, item 2: `Run a supervised pilot with one clinic using consented data, and collect feedback on the 30-second briefing and patient record flow.`
- Next 30 Days, item 3: `Add automated tests and explore prescription and lab-report extraction as the next input path.`

### Visual direction

- Three large metric tiles across the top.
- "Next 30 Days" as a numbered list with short lines.
- Add a small disclaimer: `Prototype. Fictional synthetic data. Not a medical device.`

### Speaker note

We are not claiming beta adoption yet. These are the numbers the prototype actually demonstrates: one record across three hospitals, a 30-second briefing, consent gating on every clinical read and write, and alerts that stay deterministic.

---

## Page 7: The Team

### Template slots

- Heading: `Thank you.`
- Questions line: `Questions? Find us at the demo table or on the Studio1 Discord.`
- Contact: `[add contact email]`
- Member One: `Koyel Ghosh: Developer · GitHub @KoyelGhosh`
- Member Two: `Sayantan Bharati: Developer · GitHub @Sayantan-B-dev`

### Visual direction

- Clean closing slide with the MyCureSync mark and the emerald brand colour.
- Keep the two member blocks equal in size.
- Optional QR code to the live app or GitHub repo if the template has space.

### Speaker note

Thank you. The live app and the code are linked on the demo slide. All demo data is fictional.
