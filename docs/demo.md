# 3-minute demo

A timed script for the 3-minute demo is in [`demo-video.md`](demo-video.md).

The seed already contains Sohini Chatterjee's (`PAT-31E7EE2F`) history across Northaven Multispeciality Hospital (2026-08-22 routine check, 2026-12-01 fever and cough) and Bidhannagar Nursing Home (2026-12-14 cough follow-up). Records persist in Neon PostgreSQL; run `npm run db:reset` before a fresh take (drops and rebuilds all tables, then loads the v5 seed) or `npm run seed` to restore/update the CSV seed rows without deleting app-created rows, then run `npm run memory:sync` with the app running so Geniffy has all 19 seeded visits.

Seeded login credentials (fictional demo accounts) are also listed compactly in `src/data/seed/credentials/patients.csv` and `src/data/seed/credentials/doctors.csv`. Every seeded doctor uses password `Doctor@2026` and every seeded patient uses `Patient@2026`; raw passwords and scrypt hashes stay in the main seed CSVs.

| Doctor | Login email | Department |
|---|---|---|
| Dr. Madhumita Roy | `madhumita.roy@doctors.example.com` | General Medicine |
| Dr. Arindam Basu | `arindam.basu@doctors.example.com` | Pulmonology |
| Dr. Rukmini Iyer | `rukmini.iyer@doctors.example.com` | Family Medicine |
| Dr. Sayan Ghoshal | `sayan.ghoshal@doctors.example.com` | Orthopaedics |
| Dr. Farhan Qureshi | `farhan.qureshi@doctors.example.com` | Internal Medicine |
| Dr. Tanuka Bhattacharya | `tanuka.bhattacharya@doctors.example.com` | Cardiology |

Seeded patients sign in at `/login` with their email from `src/data/seed/patients.csv` and the password `Patient@2026` (for example Sohini Chatterjee at her email on that row), so you can switch between multiple patient accounts. Google sign-in still works when OAuth is configured (a fresh Google account creates a new patient row). Sohini has granted consent to four seeded doctors, so those doctors see her immediately.

| Time | Step | Show |
|---|---|---|
| 0:00 | Problem | paper files get lost between hospitals |
| 0:20 | Sign in | Doctor signs in at `/login` with a seeded account (or registers at `/register`); patient signs in at `/login` with their email + password (seeded demo password `Patient@2026`) or Google |
| 0:35 | Approve | Admin approves a newly registered doctor in `/admin`; unapproved doctors otherwise stay on `/pending` |
| 0:50 | Consent | Patient opens `/patient/doctors` and grants a doctor (for example Dr. Madhumita Roy); the doctor's `/patients` list then shows Sohini |
| 1:20 | Record | open Sohini's read-only profile as the doctor: visits carry the free-text hospital names, allergy, medicines and tests |
| 1:45 | Retrieve | as the patient, open `/patient/summary`: the 30-second briefing and alerts across hospitals |
| 2:05 | Continue | as the patient, add a visit on `/patient`: choose the doctor, type the hospital name, prescribe amoxicillin and order a CBC; both alerts fire live |
| 2:20 | Save | the visit saves directly (no approval request); the doctor refreshes `/patients/[id]` and sees the new visit and alerts |
| 2:40 | Correct | the patient stops a medicine or changes a dose, then asks "What do you remember?"; memory reflects the correction |
| 2:50 | Access | the patient revokes the doctor's consent; the doctor's `/patients` list drops Sohini and the detail route is denied |
| 3:00 | Forget | the patient erases their history; the record is no longer readable |

Doctors are read-only viewers: they never enter or edit clinical data. Only the patient enters visits, medicines, allergies and tests, and only the patient sees the 30-second summary and "What do you remember?" box. The dev-only admin sign-in signs in as the first seeded doctor (Dr. Madhumita Roy) and keeps the admin dashboard available for doctor approvals, consents and clinical table maintenance.

Say that the data is fictional. Memory is provided by Geniffy (one space per patient; 8 seeded patient spaces, 19 visit sources after `npm run memory:sync`) with a deterministic fallback: check the patient's "From memory" notes (including prior episodes, lessons and follow-ups when Geniffy has them) and ask a question (one Bengali quick-question is included) after saving a visit, and confirm the source on the Geniffy Requests page. Show the "Memory profile" card on the patient page and, as the patient, use "Download my memory" on `/patient` — it only ever exports that patient's own space. The visit form and ask box have an `EN` / `বাংলা` dictation toggle (`en-IN` / `bn-IN`); Bengali words are saved verbatim, with no translation. Run `npm run memory:sync` after seeding/resetting before a demo so seeded visits are recallable.
