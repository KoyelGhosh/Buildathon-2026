# 3-minute demo

The seed already contains both hospital visits for Rina Das (`PAT-101`). Records persist in Neon PostgreSQL; run `npm run seed` to restore the seeded rows before a take (app-created rows are not deleted).

| Time | Step | Show |
|---|---|---|
| 0:00 | Problem | paper files get lost between hospitals |
| 0:20 | Sign in | Patient signs in with Google (a patient record is created on first sign-in); hospital registers at `/register` with email + password |
| 0:35 | Approve | Admin approves the new hospital in `/admin`; unapproved hospitals otherwise stay on `/pending` |
| 0:50 | Ask | Hospital requests access to Rina Das from her directory row |
| 1:05 | Consent | Patient opens `/patient/requests`, approves access, then `/patient/hospitals` shows the hospital with a revoke action |
| 1:20 | Record | open Rina's profile as the hospital: Hospital A allergy and CBC, Hospital B follow-up |
| 1:45 | Retrieve | summary shows both hospitals and the 30-second briefing |
| 2:05 | Continue | start a visit, choose an attending doctor, prescribe amoxicillin and order CBC; both alerts fire |
| 2:20 | Approve | submitting only creates a pending record request — switch to the patient, approve it, then refresh the hospital view: the visit and alerts are there |
| 2:40 | Correct | stop a medicine or change a dose, then ask "What do you remember?" |
| 2:50 | Ownership | sign in as a second consented hospital and try to edit the visit: refused, creator hospital only |
| 3:00 | Forget | delete the history; the record is no longer readable |

Full Phase 4 round trip: register a brand-new hospital, approve it in `/admin`, log in, request access to Rina Das, approve it as the patient, submit a visit (nothing is stored yet), approve the record request, and only then show the new visit in the summary. Revoke consent from `/patient/hospitals` to show the hospital immediately loses read access.

Seeded hospitals and patients intentionally have no credentials. For local takes without Google, the dev-only admin sign-in signs in as the first seeded doctor (Demo Hospital A) and keeps the admin dashboard available.

Say that the data is fictional. Memory is provided by Geniffy (one space per patient) with a deterministic fallback: check the patient's "From memory" notes (including prior episodes, lessons and follow-ups when Geniffy has them) and ask a question (one Bengali quick-question is included) after approving a visit, and confirm the source on the Geniffy Requests page. Show the "Memory profile" card on the patient page (lasting, current, disagreements) and, as the patient, use "Download my memory" on `/patient` — it only ever exports that patient's own space. The visit form and ask box have an `EN` / `বাংলা` dictation toggle (`en-IN` / `bn-IN`); Bengali words are saved verbatim, with no translation. Run `npm run memory:sync` after seeding/resetting before a demo so seeded visits are recallable.
