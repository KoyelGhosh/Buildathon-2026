# CareThread

**A patient record that travels with the patient, so every doctor starts with the full history.**

Buildathon 2026 · Studio1 · **PS-01: Continuity of Care Across Hospitals** (Healthcare)

> Prototype for demonstration only. It uses synthetic test data and is not a medical device or a substitute for clinical judgement.

## Current status

Phase 1, the frontend migration, Phase 2, the database setup, and Phase 3, API hardening, are complete and verified. Static site content lives in `src/data/config.json`; clinical records live in Neon PostgreSQL behind the same typed repository layer (tables in `db/schema.sql`, indexes in `db/initial.sql`, fictional seed data in `db/seed.sql`). API routes validate inputs strictly, paginate lists, return consistent error codes and log requests without clinical text (see [`docs/api.md`](docs/api.md)).

Geniffy is **not connected yet**. Production auth and the Geniffy phases are tracked in [`PHASES.md`](PHASES.md).

## The problem

Patients from the districts carry paper files between Kolkata hospitals such as SSKM, NRS and Medical College, as well as private hospitals. Files go missing, tests are repeated, and allergies and failed treatments are missed in short consultations.

This affects patients with long-term conditions, their families and OPD doctors.

## Our solution

CareThread records every visit and turns the history into a summary the next doctor can read in under 30 seconds.

| Today | With CareThread |
|---|---|
| History lives in loose paper | History follows the patient |
| Allergies depend on recall | Clashing prescriptions are flagged |
| Tests get repeated | Recent tests are highlighted |

## What works now

- [x] Google OAuth via Auth.js for patients, hospital email/password accounts, plus a dev-only admin sign-in for local dashboard access
- [x] Patient-approved access and visit requests; consent can be revoked at any time
- [x] Patient directory with recorded consent per hospital
- [x] Consent gate: history is hidden until the hospital has consent
- [x] Patient profile with visits, medicines, allergies and tests
- [x] New visit form with live allergy and repeat-test checks
- [x] Voice dictation for reason and diagnosis via the browser Web Speech API
- [x] 30-second visit summary tailored to the reason for the visit
- [x] Deterministic alerts for drug-group allergy clashes and repeat tests within 30 days
- [x] Correction of stopped medicines and changed doses
- [x] "What do you remember?" answers from the demo memory layer
- [x] "Forget me" deletes the patient's history from PostgreSQL
- [x] Toastify feedback, light/dark theme and responsive layout
- [x] Real PostgreSQL persistence and migrations (`db/*.sql` + `npm run db:push`)
- [ ] Geniffy memory layer
- [ ] Prescription photo extraction

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 App Router |
| Language | TypeScript, strict |
| UI | Plain CSS ported from the reference design, inline SVG icons, no Tailwind |
| Auth | Auth.js v5: Google for patients, email + password (scrypt) for hospitals, and a dev-only hashed admin sign-in |
| Validation | Zod 4 |
| Feedback | react-toastify |
| Data now | Static JSON config + Neon PostgreSQL (seeded fictional demo data) via `@neondatabase/serverless` |
| Data next | Geniffy memory layer over the same records (Phase 5) |
| Memory next | Geniffy (planned) |

## How it works

```
Browser
   │
   ▼
App Router page ──► session check ──► consent check
   │                                      │
   ▼                                      ▼
Repository layer ───────────────► Neon PostgreSQL
   ▲                                      ▲
   │                                      │
API route handler ──► zod validation ─────┘
```

The repository and memory layers are intentionally swappable. Phase 2 replaced the in-memory demo store with Neon-backed repositories without changing pages or API contracts.

## Demo flow

1. Sign in as a hospital (register at `/register` first, or use the dev-only admin sign-in) and select **Rina Das** (`PAT-101`) from the patient directory after requesting/being granted access.
2. See the seeded history recorded at Demo Hospital A and Demo Hospital B.
3. Start a visit, pick an attending doctor, prescribe amoxicillin and order CBC: the allergy and repeat-test alerts fire before submitting.
4. The patient approves the pending visit in `/patient/requests`; then open the summary to see the 30-second briefing.
5. Ask "What do you remember?", stop a medicine, or use "Forget me".

Records persist in Neon across restarts. Run `npm run seed` to restore the seeded demo rows after testing "Forget me" (app-created visits are not deleted by seeding).

### Patient and hospital accounts

1. Hospital registers at `/register` (email + password) and waits pending; admin approves it in `/admin`.
2. Hospital logs in with email + password, opens a patient, and sends an access request.
3. Patient signs in with Google (a patient record is created on first sign-in), sees the request in `/patient/requests`, and approves — consent is granted and listed in `/patient/hospitals`.
4. Hospital submits a visit; nothing is saved yet. The patient approves the record request in their inbox.
5. Only then is the visit (with medicine/test/allergies) added; summary and alerts include it, and only the creating hospital can edit or delete it. Revoking consent in `/patient/hospitals` immediately re-locks the record.

## Getting started

**Prerequisites:** Node.js 20.9 or later and npm, plus a Neon PostgreSQL database (the app reads/writes clinical records there; there is no JSON fallback).

```bash
npm install
cp .env.example .env.local   # set AUTH_SECRET, NEON_DATABASE_URL and NEON_DATABASE_URL_UNPOOLED
npm run db:push              # runs db/schema.sql, db/initial.sql, db/seed.sql and prints row counts
npm run dev
```

The same SQL files can instead be pasted into the Neon SQL Editor in that order. `npm run seed` re-runs only `db/seed.sql`; `npm run db:verify` prints the seeded row counts.

Open [http://localhost:3000](http://localhost:3000).

For local development, the dev-only admin sign-in below also works without Google credentials (it signs in as the first doctor row).

For local development only, a tiny **Admin** button in the nav opens a popup admin sign-in when `ADMIN_LOGIN_ENABLED=true`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` are set in `.env.local`. Keep the real password only in `.env.local`, never commit it, and never enable admin sign-in in production. `ADMIN_PASSWORD` may be a plain dev password or a `scrypt$...` hash. Admin sign-in does not bypass patient consent. After signing in, the **Admin dashboard** nav item (visible only to admin sessions) opens `/admin` with tabs to manage hospitals (approve/reject pending applications, edit, revoke approval), doctors, patients, consents, and — for patients consented to the admin's hospital — visits, medicines, allergies and tests.

### Google OAuth

1. Create an OAuth client in Google Cloud Console.
2. Add `http://localhost:3000/api/auth/callback/google` locally, and `https://your-domain.com/api/auth/callback/google` in production, as authorized redirect URIs.
3. Set `AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET` and a strong `AUTH_SECRET` in `.env.local`.

Google sign-in is patient-only: the account email resolves to a `patients` row and an unknown email creates a patient profile with name + email (age/sex are completed later on `/patient`). No doctor row or admin action is needed. Hospitals use email + password registration at `/register`, not Google. The session stores identity only; the patient/hospital is re-resolved from data on every request.

### Environment variables

| Variable | Description |
|---|---|
| `AUTH_URL` | Public app URL, for example `http://localhost:3000` locally or `https://your-domain.com` in production |
| `AUTH_SECRET` | Signs Auth.js sessions; required outside local development |
| `AUTH_GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `AUTH_GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `AUTH_GOOGLE_REDIRECT_URI` | Reference callback URL that must match Google Cloud; Auth.js derives the callback from `AUTH_URL` |
| `PRODUCTION` | Set to `true` in production to hide developer-only explanatory copy in the UI |
| `ADMIN_LOGIN_ENABLED` | Enables the dev-only admin sign-in when not in production |
| `ADMIN_USERNAME` | Development admin username; local `.env.local` only |
| `ADMIN_PASSWORD` | Development admin password or `scrypt$...` hash; `.env.local` only, never production |
| `NEON_DATABASE_URL` | Neon pooled PostgreSQL connection string, used by the app |
| `NEON_DATABASE_URL_UNPOOLED` | Neon direct connection string used by the setup scripts (`npm run db:push` / `npm run seed`) |
| `GENIFFY_API_KEY` | Geniffy server-side key, used in Phase 5 |

### Scripts

| Command | Does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript without emitting files |
| `npm run db:push` | Run `db/schema.sql`, `db/initial.sql`, `db/seed.sql` against Neon (unpooled URL), then print row counts |
| `npm run seed` | Re-run only `db/seed.sql` |
| `npm run db:verify` | Print seeded row counts only |
| `npm run db:reset` | **DEV ONLY — destructive:** run `db/reset.sql` (drops all tables), then re-run `db/schema.sql`, `db/initial.sql`, `db/seed.sql` and print counts. Never run against production |

There is no automated test suite in this phase, by request. Changes are verified with `typecheck`, `lint`, `build` and manual API/browser checks.

## Project structure

```
src/app/                   pages, layouts and API route handlers
src/components/            shell, auth, patients, visits, summary and UI primitives
src/data/config.json       static site content/configuration
db/                        schema.sql, initial.sql (indexes), seed.sql (fictional demo data)
scripts/db-run.mjs         runs the db/*.sql files against Neon (npm run db:push / seed)
src/lib/config/            zod schema, types and config loader
src/lib/repositories/      swappable doctor, patient and clinical data access (Neon-backed)
src/lib/server/            Neon client (db.ts) and dev admin auth
src/lib/memory/            deterministic demo memory; Geniffy will live in src/lib/memory.ts
src/lib/                   alerts, summary, validation, session and API helpers
src/styles/                modular CSS ported from the reference design
src/auth.ts                Auth.js configuration
PHASES.md                  build phases and current status
docs/                      architecture, API, fields, demo and Geniffy notes
refernece/                 static design reference, not used at runtime
```

## Geniffy (planned)

All Geniffy code will live in `src/lib/memory.ts`, and only that file will import the SDK. The current demo memory is deterministic and local, in `src/lib/memory/demo.ts`.

| Function | Planned Geniffy call | Purpose |
|---|---|---|
| `spaceFor` | `client.space()` | Isolate each patient's history |
| `remember` | `memories.add()` | Save diagnosis, medicines, allergies, tests, date and hospital |
| `recall` | `briefing({ cue })` | Retrieve history for the reason of the visit |
| `correct` | `memories.correct()` | Update a stopped medicine or changed dose |
| `forget` | `client.forgetSpace()` | Erase a patient's history |
| `ask` | `context()` | "What do you remember?" |

Briefings are shown as notes and never decide an alert.

## Privacy and safety

- Every seeded patient, doctor and hospital is fictional.
- Keys stay server-side in `.env.local` and are never committed or printed.
- The patient/hospital identity comes from the session, but is re-resolved from data before each read or write; patient routes never accept another patient's id.
- Consent is checked before any patient history is read or written. A missing consent returns `403 FORBIDDEN_CONSENT`.
- Clinical records persist in PostgreSQL across restarts; seeded demo rows can be restored with `npm run seed`. No clinical text is logged.
- Google OAuth sends sign-in identity to Google. Geniffy, when connected, will process memory text with third-party models.
- Alerts support the doctor's decision and do not replace it. The absence of an alert does not mean a prescription is safe.

## Roadmap

See [`PHASES.md`](PHASES.md) for the database, API hardening, production auth, Geniffy and demo-polish phases.
