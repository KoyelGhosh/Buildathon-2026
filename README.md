# CareThread

**A patient record that travels with the patient, so every doctor starts with the full history.**

Buildathon 2026 · Studio1 · **PS-01: Continuity of Care Across Hospitals** (Healthcare)

> Prototype for demonstration only. It uses synthetic test data and is not a medical device or a substitute for clinical judgement.

## Current status

Phases 1-5.5 (frontend migration, database setup, API hardening, patient/hospital accounts and patient-approved records, Geniffy memory core and product extras) are complete and verified. Static site content lives in `src/data/config.json`; clinical records live in Neon PostgreSQL behind the same typed repository layer (tables in `db/schema.sql`, indexes in `db/initial.sql`, fictional seed data in `src/data/seed/*.csv`). API routes validate inputs strictly, paginate lists, return consistent error codes and log requests without clinical text (see [`docs/api.md`](docs/api.md)).

Geniffy saves each patient-approved visit in that patient's own space, supplies the "From memory" notes and parts (episodes, lessons, intentions) in the 30-second summary, answers "What do you remember?" with citations, shows a lasting/current patient profile with disagreements, lets the patient download their own memory, and is corrected/erased alongside the PostgreSQL record, with the deterministic demo memory as fallback (see [`docs/geniffy.md`](docs/geniffy.md)). The visit form and ask box offer `en-IN` / `bn-IN` voice dictation and save Bengali words verbatim. Next phases are tracked in [`PHASES.md`](PHASES.md).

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
- [x] Geniffy memory layer: approved visits saved per-patient, "From memory" summary notes, "What do you remember?" with citations
- [x] "Forget me" deletes the patient's history from PostgreSQL and erases the Geniffy space
- [x] Toastify feedback, light/dark theme and responsive layout
- [x] Real PostgreSQL persistence and migrations (`db/*.sql` + `npm run db:push`)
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
| Memory | Geniffy TypeScript SDK (`geniffy` 0.8.0) with deterministic demo fallback |

## Memory

| Layer | Choice |
|---|---|
| Record of truth | Neon PostgreSQL; alerts are decided in code from it |
| Memory | Geniffy: one space per patient (`patient_<id>`), one source per visit (`visit-<id>`) |
| Fallback | `MEMORY_PROVIDER=auto` falls back to the deterministic demo memory in `src/lib/memory/demo.ts` when Geniffy is unavailable |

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

Seeded hospital logins (fictional demo accounts; raw passwords and scrypt hashes are in `src/data/seed/hospitals.csv`):

| Hospital | Login email | Password |
|---|---|---|
| Northaven Multispeciality Hospital | `reception@northaven.example.com` | `Northaven@2026` |
| Bidhannagar Nursing Home | `frontdesk@bidhannagar.example.com` | `Bidhannagar@2026` |
| Dakshin Kolkata Medical Centre | `helpdesk@dakshin.example.com` | `Dakshin@2026` |

1. Sign in as **Northaven Multispeciality Hospital** (or register a hospital at `/register`) and select **Sohini Chatterjee** (`PAT-31E7EE2F`) from the patient directory after requesting/being granted access.
2. See the seeded history recorded at Northaven Multispeciality Hospital and Bidhannagar Nursing Home (allergy penicillin, azithromycin, CBC; follow-up with amoxicillin and repeat CBC).
3. Start a visit, pick an attending doctor, prescribe amoxicillin and order CBC: the allergy and repeat-test alerts fire before submitting.
4. The patient approves the pending visit in `/patient/requests`; then open the summary to see the 30-second briefing.
5. Ask "What do you remember?", stop a medicine, or use "Forget me".

Seed patients use reserved `@example.com` emails, so Google sign-in with a real account creates a new patient row; change a seeded patient's email to your Google email if you want to sign in as that patient. Records persist in Neon across restarts. Run `npm run seed` to restore/update the seeded rows from `src/data/seed/*.csv` after testing "Forget me" (app-created rows are not deleted; seeded rows are upserted by id).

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
npm run db:push              # runs db/schema.sql, db/initial.sql, loads src/data/seed/*.csv and prints row counts
npm run dev
```

`db/schema.sql` and `db/initial.sql` can instead be pasted into the Neon SQL Editor; load the seed with `npm run seed`. The seed loader validates column sets, UUID-style ids, foreign-key/consistency links (doctor/hospital, patient/hospital/visit), derived patient spaces, approval request payloads and scrypt hashes (each hospital's `password_hash` must match its raw `password` column) before upserting. `npm run seed` re-runs only the CSV seed; `npm run db:verify` prints the row counts.

The CSVs live in `src/data/seed/` and are editable by hand: `hospitals.csv`, `doctors.csv`, `patients.csv`, `consents.csv`, `visits.csv`, `medicines.csv`, `allergies.csv`, `tests.csv`, `approval_requests.csv`. Rows link by id. Raw data stays in the CSVs (`password` beside the stored `password_hash`; readable ids, dates and clinical text); derived values such as the patient `space` (`patient_<first 8 hex of PAT id, lowercase>`) are generated by the loader and are not columns in `patients.csv`.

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
| `GENIFFY_API_KEY` | Geniffy server-side key; only read in `src/lib/memory.ts` |
| `MEMORY_PROVIDER` | `auto` (default: Geniffy when the key works, demo fallback), `geniffy` (force), `demo` (force local demo memory) |

### Scripts

| Command | Does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript without emitting files |
| `npm run db:push` | Run `db/schema.sql`, `db/initial.sql`, then upsert `src/data/seed/*.csv` against Neon (unpooled URL), then print row counts |
| `npm run seed` | Validate and upsert only `src/data/seed/*.csv` |
| `npm run db:verify` | Print table row counts only |
| `npm run db:reset` | **DEV ONLY — destructive:** run `db/reset.sql` (drops all tables), then re-run `db/schema.sql`, `db/initial.sql`, upsert `src/data/seed/*.csv` and print counts. Never run against production |
| `npm run memory:sync` | Backfill every PostgreSQL visit into its patient's Geniffy space (idempotent; run with the app running, after seed/reset or a forget-restore) |

There is no automated test suite in this phase, by request. Changes are verified with `typecheck`, `lint`, `build` and manual API/browser checks.

## Project structure

```
src/app/                   pages, layouts and API route handlers
src/components/            shell, auth, patients, visits, summary and UI primitives
src/data/config.json       static site content/configuration
src/data/seed/             fictional seed CSVs (hospitals, doctors, patients, consents, visits, medicines, allergies, tests, approval_requests)
db/                        schema.sql, initial.sql (indexes)
scripts/db-run.mjs         runs db/*.sql and upserts src/data/seed/*.csv against Neon (npm run db:push / seed)
scripts/memory-sync.mjs    calls the dev-only sync route to backfill Geniffy (npm run memory:sync)
src/lib/config/            zod schema, types and config loader
src/lib/repositories/      swappable doctor, patient and clinical data access (Neon-backed)
src/lib/server/            Neon client (db.ts) and dev admin auth
src/lib/memory.ts          the only Geniffy SDK importer: save, briefing, ask, delete, forget, fallback
src/lib/memory-sync.ts     visit re-add after edits and the backfill used by memory:sync
src/lib/memory/            deterministic demo memory fallback
src/lib/                   alerts, summary, validation, session and API helpers
src/styles/                modular CSS ported from the reference design
src/auth.ts                Auth.js configuration
PHASES.md                  build phases and current status
docs/                      architecture, API, fields, demo and Geniffy notes
refernece/                 static design reference, not used at runtime
```

## Geniffy

Geniffy is the memory layer in the core flow. All SDK code lives in [`src/lib/memory.ts`](src/lib/memory.ts) (the only file importing `geniffy`) and [`src/lib/memory-sync.ts`](src/lib/memory-sync.ts); the deterministic fallback is in [`src/lib/memory/demo.ts`](src/lib/memory/demo.ts). Details: [`docs/geniffy.md`](docs/geniffy.md).

| Function | Geniffy call | Purpose |
|---|---|---|
| `rememberVisit` | `client.space("patient_" + id)`, `setPerson(name)`, `memories.add({ text, externalId: "visit-" + visitId, saidAt, timezone, labels })` | Save an approved visit (date, hospital, reason, diagnosis, allergies, medicines, tests) — only after PostgreSQL insert |
| `recallBriefing` | `briefingFull({ cue })` | "From memory" dashboard (state, next steps, last visit, earlier episodes, lessons, known facts) in the 30-second summary |
| `askPatientMemory` | `ask(question)` | "What do you remember?" answer plus citations (works for Bengali questions over English facts) |
| `syncVisitMemory` | `memories.add()` under the same `externalId` | Re-add after medicine correction or visit edit; Geniffy retracts facts that no longer hold |
| `forgetVisit` | `sources.delete({ externalId })` | Remove the source of a deleted visit |
| `forgetPatientMemory` | `client.forgetSpace("patient_" + id)` | "Forget me": erase the patient's whole space |

`MEMORY_PROVIDER=auto` (default) uses Geniffy when `GENIFFY_API_KEY` is set and healthy and falls back to the PostgreSQL-built demo memory if the key is missing/revoked or Geniffy is unreachable, so the summary, alerts and app keep working. `geniffy` forces Geniffy (failures show "Memory unavailable"); `demo` forces local demo memory. A failed memory save never discards the PostgreSQL record. Briefings are shown as notes and never decide an alert; `POST /api/patients/[id]/check` and `src/lib/alerts.ts` stay pure PostgreSQL/code.

Run `npm run memory:sync` (with the app running) after seeding or resetting to backfill seeded visits into Geniffy. Learning takes seconds to a minute, so the UI shows "Memory updating". Admin dashboard clinical edits intentionally do not sync to Geniffy.

## Privacy and safety

- Every seeded patient, doctor and hospital is fictional. Seeded hospital passwords are fictional demo credentials kept in `src/data/seed/hospitals.csv` beside their scrypt hashes; real secrets stay server-side in `.env.local` and are never committed or printed.
- The patient/hospital identity comes from the session, but is re-resolved from data before each read or write; patient routes never accept another patient's id.
- Consent is checked before any patient history is read or written. A missing consent returns `403 FORBIDDEN_CONSENT`.
- Clinical records persist in PostgreSQL across restarts; seeded demo rows can be restored with `npm run seed`. No clinical text is logged; Geniffy errors log ids and `requestId` only.
- Google OAuth sends sign-in identity to Google. Geniffy processes saved visit text on its servers (one space per patient) to build briefings and answers.
- Alerts support the doctor's decision and do not replace it. The absence of an alert does not mean a prescription is safe.

## Roadmap

See [`PHASES.md`](PHASES.md) for the database, API hardening, production auth, Geniffy and demo-polish phases.
