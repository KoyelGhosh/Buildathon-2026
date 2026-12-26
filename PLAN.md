# MyCureSync: Build Plan (PS-01, Path 1)

Coding agent: `README.md` says what the product is. This file says what to build and when. Check SDK signatures at https://docs.geniffy.com before using them.

## Stack
- Next.js 16 (App Router), TypeScript strict, plain CSS ported from the reference
- Route handlers for server logic
- Auth.js v5: email+password credentials for patients (seeded in `patients.csv`; optional Google OAuth too) and for admin-approved doctors (v5, see `PHASES.md` ## v5); dev-only admin sign-in unchanged
- PostgreSQL on Neon via `@neondatabase/serverless` raw SQL (`db/*.sql` is the source of truth; Phase 2 done 15 Dec 2026)
- Geniffy (`geniffy` package), server side only
- Deploy on Vercel
- No LLM for now: the summary is built in code from the records, with the Geniffy briefing

## Screens
1. Login: split panels — patient email+password (or Google) sign-in; doctor email+password sign-in, linking to doctor registration.
2. Doctor registration: public form (`name`, `department`, `email`, `password`) → pending → admin approval in `/admin` → Doctors.
3. Doctor patient list and patient page (read-only): only patients currently granted to that doctor, consent-gated; history, memory profile card.
4. Patient portal `/patient`: profile edit, add/edit/delete own visits (doctor pick, free-text hospital name, live alerts), medicines, allergies, tests, follow-up intentions and "Forget me".
5. Patient doctors page `/patient/doctors`: grant/revoke doctor access.
6. Patient summary `/patient/summary`: alerts, 30-second summary, "From memory" briefing, "What do you remember?", follow-up marking.

## Tables
doctors (`id, name, email, password_hash, department, role, approved`), patients (`email`, nullable age/sex), consents (`patient_id, doctor_id, granted`), visits (`doctor_id`, free-text `hospital_name`), medicines, allergies, tests. No hospital table, no `approval_requests` (removed in v5).

## Alerts (2)
- Allergy clash: new medicine matches a recorded allergy, with a small drug-group map (penicillin: amoxicillin, ampicillin).
- Repeat test: same test within 30 days.
- Extended rules in `src/lib/alert-core.ts` (duplicate therapy, stale test, no indication) are code-decided from PostgreSQL.

## Schedule
| Date | Done when |
|---|---|
| 14 Dec | App runs, Neon tables seeded, one Geniffy save and briefing works |
| 15 Dec | Login, consent, visit saved to PostgreSQL and Geniffy |
| 16 Dec | Summary at Hospital B; correct and forget work |
| 17 Dec | Both alerts, "What do you remember?" |
| 18 Dec | Voice dictation (half day), deploy, README, video |
| 19 Dec | Submit. No new features |
| Phase 4 | Patient + staff accounts, patient-approved records — done, superseded by v5 |
| v5 | Patient-owned record, admin-approved read-only doctor accounts, hospital as free-text on visits — done |

## Order if time runs out
1. Core: save, return, retrieve, continue
2. Alerts, correct, forget
3. Voice: dictation into the visit form with the browser Web Speech API (`en-IN`)
4. Stretch: prescription photo

Untick or remove from `README.md` whatever is not built.

## Tests
- Save a note, wait with `sources.wait`, briefing finds it, erase the space.
- Patient A's recall never shows patient B's data.
- A doctor without consent is refused.
- Both alerts fire.
- v5: patient session cannot open doctor/admin routes or another patient's data; unapproved doctor login refused (`403 PENDING_APPROVAL` + `/pending`); doctor sees only granted patients and gets `403 FORBIDDEN_CONSENT` after revoke; only the patient can create/edit/delete clinical records; doctor delete rejected when the doctor has visits or is the admin session's own doctor.

## Submission
- [ ] Demo link
- [ ] Public repo with a `LICENSE`
- [ ] README ticks match what works
- [ ] 3-minute video
- [ ] Feedback form: https://forms.gle/mLqomeCAViCzQPEN7
