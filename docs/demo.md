# 3-minute demo

A timed script for the 3-minute demo is in [`demo-video.md`](demo-video.md).

The seed already contains Sohini Chatterjee's (`PAT-31E7EE2F`) history across Northaven Multispeciality Hospital (2026-08-22 routine check, 2026-12-01 fever and cough) and Bidhannagar Nursing Home (2026-12-14 cough follow-up). Records persist in Neon PostgreSQL; run `npm run seed` to restore/update the CSV seed rows before a take (app-created rows are not deleted), then run `npm run memory:sync` with the app running so Geniffy has all 19 seeded visits.

Seeded hospital logins (fictional demo accounts; raw passwords and scrypt hashes are in `src/data/seed/hospitals.csv`):

| Hospital | Login email | Password |
|---|---|---|
| Northaven Multispeciality Hospital | `reception@northaven.example.com` | `Northaven@2026` |
| Bidhannagar Nursing Home | `frontdesk@bidhannagar.example.com` | `Bidhannagar@2026` |
| Dakshin Kolkata Medical Centre | `helpdesk@dakshin.example.com` | `Dakshin@2026` |

Seeded patient emails are reserved `@example.com` addresses. Before a take, sign in as Sohini by updating her email in `/admin` (Patients) to your Google account, or use a fresh Google account to create a new patient and walk through the same flow. Both seeded hospitals already have Sohini's consent.

| Time | Step | Show |
|---|---|---|
| 0:00 | Problem | paper files get lost between hospitals |
| 0:20 | Sign in | Hospital signs in at `/login` with the Northaven seeded account (or registers at `/register`); patient signs in with Google at `/login` |
| 0:35 | Approve | Admin approves a newly registered hospital in `/admin`; unapproved hospitals otherwise stay on `/pending` |
| 0:50 | Ask | As Northaven, request access to Sohini Chatterjee (`PAT-31E7EE2F`) from her directory row |
| 1:05 | Consent | Patient opens `/patient/requests`, approves access, then `/patient/hospitals` shows the hospital with a revoke action |
| 1:20 | Record | open Sohini's profile as Northaven: Northaven allergy + CBC and Bidhannagar follow-up |
| 1:45 | Retrieve | summary shows both hospitals and the 30-second briefing |
| 2:05 | Continue | start a visit, choose an attending doctor, prescribe amoxicillin and order CBC; both alerts fire |
| 2:20 | Approve | submitting only creates a pending record request — switch to the patient, approve it, then refresh the hospital view: the visit and alerts are there |
| 2:40 | Correct | stop a medicine or change a dose, then ask "What do you remember?" |
| 2:50 | Ownership | sign in at Bidhannagar (also consented) and try to edit Northaven's seeded visit: refused, creator hospital only |
| 3:00 | Forget | delete the history; the record is no longer readable |

Full Phase 4 round trip: register a brand-new hospital, approve it in `/admin`, log in, request access to Sohini Chatterjee, approve it as the patient, submit a visit (nothing is stored yet), approve the record request, and only then show the new visit in the summary. Revoke consent from `/patient/hospitals` to show the hospital immediately loses read access.

The dev-only admin sign-in signs in as the first seeded doctor (Dr. Madhumita Roy at Northaven) and keeps the admin dashboard available.

Say that the data is fictional. Memory is provided by Geniffy (one space per patient; 8 seeded patient spaces, 19 visit sources after `npm run memory:sync`) with a deterministic fallback: check the patient's "From memory" notes (including prior episodes, lessons and follow-ups when Geniffy has them) and ask a question (one Bengali quick-question is included) after approving a visit, and confirm the source on the Geniffy Requests page. Show the "Memory profile" card on the patient page (lasting, current, disagreements) and, as the patient, use "Download my memory" on `/patient` — it only ever exports that patient's own space. The visit form and ask box have an `EN` / `বাংলা` dictation toggle (`en-IN` / `bn-IN`); Bengali words are saved verbatim, with no translation. Run `npm run memory:sync` after seeding/resetting before a demo so seeded visits are recallable.
