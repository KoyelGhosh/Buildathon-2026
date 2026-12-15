# CareThread: Build Plan (PS-01, Path 1)

Coding agent: `README.md` says what the product is. This file says what to build and when. Check SDK signatures at https://docs.geniffy.com before using them.

## Stack
- Next.js 16 (App Router), TypeScript strict, plain CSS ported from the reference
- Route handlers for server logic
- Auth.js v5: Google OAuth for patients, email+password credentials for hospitals (Phase 4, see `PHASES.md`); dev-only admin sign-in unchanged
- PostgreSQL on Neon via `@neondatabase/serverless` raw SQL (`db/*.sql` is the source of truth; Phase 2 done 15 Dec 2026)
- Geniffy (`geniffy` package), server side only
- Deploy on Vercel
- No LLM for now: the summary is built in code from the records, with the Geniffy briefing

## Screens
1. Login (Phase 4): split panels — patient Google sign-in; hospital email+password sign-in.
2. Hospital registration (Phase 4): public form → pending → admin approval in the existing dashboard.
3. Hospital patient list and patient page: consent status/access request, history, "Forget me".
4. New visit: form in `docs/fields.md` with doctor select; submit creates a patient-approval request (Phase 4); stop a medicine or change a dose (creator hospital only).
5. Summary: alerts, 30-second summary, "From memory" briefing, "What do you remember?".
6. Patient profile (Phase 4, patient session only): own profile edit, request inbox (approve/reject), granted hospitals, own summary.

## Tables
hospitals (+ Phase 4 login email/password_hash), doctors (directory only, no logins), patients (+ Phase 4 email, nullable age/sex), consents, visits, medicines, allergies, tests, approval_requests (Phase 4: patient-approved access/record requests)

## Alerts (2)
- Allergy clash: new medicine matches a recorded allergy, with a small drug-group map (penicillin: amoxicillin, ampicillin).
- Repeat test: same test within 30 days.

## Schedule
| Date | Done when |
|---|---|
| 14 Dec | App runs, Neon tables seeded, one Geniffy save and briefing works |
| 15 Dec | Login, consent, visit saved to PostgreSQL and Geniffy |
| 16 Dec | Summary at Hospital B; correct and forget work |
| 17 Dec | Both alerts, "What do you remember?" |
| 18 Dec | Voice dictation (half day), deploy, README, video |
| 19 Dec | Submit. No new features |
| Phase 4 | Patient + hospital accounts, patient-approved records — full spec in `PHASES.md` ## Phase 4 (docs + DB schema written; code next) |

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
- Phase 4: patient session cannot open doctor routes or another patient's pages; hospital visit exists only after patient approval (reject = nothing inserted); non-creator hospital edit/delete refused; unapproved hospital login refused.

## Submission
- [ ] Demo link
- [ ] Public repo with a `LICENSE`
- [ ] README ticks match what works
- [ ] 3-minute video
- [ ] Feedback form: https://forms.gle/mLqomeCAViCzQPEN7
