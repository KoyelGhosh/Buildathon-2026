# 3-minute demo

The seed already contains both hospital visits for Rina Das (`PAT-101`). Restart the dev server before a take to reset the in-memory store.

| Time | Step | Show |
|---|---|---|
| 0:00 | Problem | paper files get lost between hospitals |
| 0:20 | Sign in | Register a hospital (email+password), admin approves it in `/admin`, hospital logs in; patient signs in with Google (Phase 4 flow — until it lands, Google doctor sign-in as before) |
| 0:30 | Directory | Rina Das and her consent state |
| 0:45 | Record | open the profile: Hospital A allergy and CBC, Hospital B follow-up |
| 1:15 | Retrieve | summary shows both hospitals and the 30-second briefing |
| 1:50 | Continue | start a visit, prescribe amoxicillin and order CBC; both alerts fire |
| 2:20 | Correct | stop a medicine or change a dose, then ask "What do you remember?" |
| 2:40 | Forget | delete the history; the record is no longer readable |

Phase 4 flow (once implemented, see `PHASES.md`): register a brand-new hospital with email + password, approve it in the admin dashboard, log in as that hospital, request access to Rina Das, then — signed in as the patient with Google — approve the access request in the profile inbox. Submit a visit as the hospital (nothing is saved yet), switch back to the patient, approve the record request, and only then show the summary with the new visit and its alerts. Try editing that visit from a second hospital account: it is refused (creator hospital only).

Until Phase 4 lands: sign in with Google using a seeded doctor email from `db/seed.sql` (Demo Hospital A: `ananya.sen@hospital-a.demo.in`; Hospital B: `rajesh.roy@hospital-b.demo.in`) — the Google account email must match the doctor row. For local takes without Google, the dev-only admin sign-in also signs in as the first doctor (Demo Hospital A).

Say that the data is fictional. Records persist in Neon PostgreSQL; memory answers are still the deterministic demo layer until Phase 5 (Geniffy), and only patient-approved records will be remembered there.
