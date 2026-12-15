# CareThread: Build Plan (PS-01, Path 1)

Coding agent: `README.md` says what the product is. This file says what to build and when. Check SDK signatures at https://docs.geniffy.com before using them.

## Stack
- Next.js 16 (App Router), TypeScript strict, plain CSS ported from the reference
- Route handlers for server logic
- Auth.js v5 with Google OAuth; dev-only demo provider
- PostgreSQL on Neon via `@neondatabase/serverless` raw SQL (`db/*.sql` is the source of truth; Phase 2 done 15 Dec 2026)
- Geniffy (`geniffy` package), server side only
- Deploy on Vercel
- No LLM for now: the summary is built in code from the records, with the Geniffy briefing

## Screens (4)
1. Login: Google OAuth; development demo sign-in when enabled.
2. Patient list and patient page: consent, history, "Forget me".
3. New visit: form in `docs/fields.md`; stop a medicine or change a dose.
4. Summary: alerts, 30-second summary, "From memory" briefing, "What do you remember?".

## Tables
hospitals, doctors, patients, consents, visits, medicines, allergies, tests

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

## Submission
- [ ] Demo link
- [ ] Public repo with a `LICENSE`
- [ ] README ticks match what works
- [ ] 3-minute video
- [ ] Feedback form: https://forms.gle/mLqomeCAViCzQPEN7
