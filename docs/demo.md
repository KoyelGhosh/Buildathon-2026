# 3-minute demo

The seed already contains both hospital visits for Rina Das (`PAT-101`). Restart the dev server before a take to reset the in-memory store.

| Time | Step | Show |
|---|---|---|
| 0:00 | Problem | paper files get lost between hospitals |
| 0:20 | Sign in | Google OAuth with a seeded doctor email (Demo Hospital A) |
| 0:30 | Directory | Rina Das and her consent state |
| 0:45 | Record | open the profile: Hospital A allergy and CBC, Hospital B follow-up |
| 1:15 | Retrieve | summary shows both hospitals and the 30-second briefing |
| 1:50 | Continue | start a visit, prescribe amoxicillin and order CBC; both alerts fire |
| 2:20 | Correct | stop a medicine or change a dose, then ask "What do you remember?" |
| 2:40 | Forget | delete the history; the record is no longer readable |

Sign in with Google using a seeded doctor email from `db/seed.sql` (Demo Hospital A: `ananya.sen@hospital-a.demo.in`; Hospital B: `rajesh.roy@hospital-b.demo.in`) — the Google account email must match the doctor row. For local takes without Google, the dev-only admin sign-in also signs in as the first doctor (Demo Hospital A).

Say that the data is fictional. Phase 1 has no database or Geniffy call, so memory answers are deterministic and changes reset when the server restarts.
