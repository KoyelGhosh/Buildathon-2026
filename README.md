<p align="center">
  <img src="public/logo/carethread-logo-v2.svg" alt="CareThread logo" width="96" height="96" />
</p>

<h1 align="center">CareThread</h1>

<p align="center"><strong>A patient record that travels with the patient.</strong></p>

<p align="center">
  Studio1 Buildathon 2026 · PS-01: Continuity of Care Across Hospitals<br />
  Next.js 16 · TypeScript · Neon PostgreSQL · Geniffy
</p>

> Prototype for demonstration only. It uses fictional synthetic data and is not a medical device or a substitute for clinical judgement.

## The problem

Patients in Kolkata move between hospitals with paper files. Records get lost, tests are repeated, and allergies or failed treatments are missed in short consultations.

## The solution

CareThread keeps the clinical record in one place, lets the patient control who can see it, and turns the history into a summary the next doctor can read in under 30 seconds.

| Without CareThread | With CareThread |
|---|---|
| History lives in loose paper files | History follows the patient |
| Allergies depend on memory | Clashing prescriptions are flagged |
| Tests get repeated | Recent tests are highlighted |

## Features

- [ ] One memory space per patient, with recorded consent
- [ ] Visit capture by text, voice or prescription photo
- [ ] 30-second visit summary, tailored to the reason for the visit
- [ ] Alerts for allergy clashes and recently repeated tests
- [ ] Correction of stopped medicines and changed doses
- [ ] "What do you remember?" view
- [ ] "Forget me" to delete a patient's history
- [ ] Stretch: extraction from handwritten prescriptions and lab reports

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) |
| Language | TypeScript |
| Server logic | Route handlers |
| Database | PostgreSQL (exact records: patients, consent, visits, medicines, allergies, tests) |
| Memory layer | [Geniffy](https://docs.geniffy.com) (`geniffy` npm package) |

## How it works

```mermaid
flowchart LR
  Patient[Patient] -->|Google sign-in and approvals| App[CareThread]
  Hospital[Hospital] -->|email and password| App
  App -->|session and consent checks| DB[(Neon PostgreSQL)]
  App -->|approved visit facts| Geniffy[Geniffy Memory]
  Geniffy -->|briefing, answers, profile| App
  DB -->|exact clinical record| App
  App -->|summary, alerts, memory| Hospital
```

PostgreSQL is the exact record of truth. **Alerts are decided in code from PostgreSQL**, never by a model. Geniffy is the memory layer: it stores approved visits in a patient-owned space and returns briefings, answers and profiles. The patient approves access and every visit record before it is saved.

## What works

- **Patient account** (Google): own profile, access and visit approvals, consented hospitals, own 30-second summary, memory download, and “Forget me”.
- **Hospital account** (email + password): registration with admin approval, patient directory, consent-gated records, visit capture with live allergy and repeat-test checks, doctor directory, and 30-second summaries.
- **Consent first**: a hospital cannot read or write a patient's history without consent. A submitted visit stays a pending request until the patient approves it. Consent can be revoked at any time.
- **Creator ownership**: only the hospital that created a visit can edit or delete it.
- **Visit summary**: a concise briefing, alerts, memory notes and a “What do you remember?” question box with citations.
- **Geniffy memory**: per-patient spaces, approved visit sources, “From memory” dashboard, lasting/current patient profile, patient export, correction and erasure.
- **Bengali support**: Bengali labels on the landing page and `EN` / `বাংলা` voice dictation in the visit form and memory question box (`en-IN` / `bn-IN`); Bengali text is stored verbatim.
- **Demo admin**: a development-only admin sign-in for approving hospitals and managing seed tables.

## Where Geniffy is used

Geniffy is the memory layer, not the record of truth. All SDK code lives in [`src/lib/memory.ts`](src/lib/memory.ts) — the only file that imports `geniffy` — with visit sync helpers in [`src/lib/memory-sync.ts`](src/lib/memory-sync.ts). The deterministic fallback lives in [`src/lib/memory/demo.ts`](src/lib/memory/demo.ts).

| When | What Geniffy does | Function |
|---|---|---|
| Patient approves a visit | Saves one source (`visit-<id>`) in the patient's `patient_<id>` space | `rememberVisit` |
| Summary opens | Builds the “From memory” notes and structured parts (episodes, lessons, intentions) | `recallBriefing` |
| Patient or doctor asks a question | Answers with the memories it used as citations | `askPatientMemory` |
| Profile card renders | Returns lasting and current facts, including disagreements | `getPatientProfile` |
| Patient downloads their memory | Exports only that patient's space as JSON | `exportPatientMemory` |
| Medicine or visit is corrected | Re-adds the same source so outdated facts are retracted | `syncVisitMemory` |
| Visit is deleted or patient uses “Forget me” | Removes the visit source or erases the whole patient space | `forgetVisit` / `forgetPatientMemory` |

Geniffy is called only after session and consent checks. A failed memory save never discards the PostgreSQL record. `MEMORY_PROVIDER` controls the behavior:

- `auto` (default): use Geniffy when `GENIFFY_API_KEY` is healthy; otherwise fall back to the deterministic PostgreSQL demo memory.
- `geniffy`: force Geniffy and show “Memory unavailable” on failure.
- `demo`: force the local deterministic fallback.

Alerts are never decided by Geniffy, and `GENIFFY_API_KEY` stays server-side. Full lifecycle, data format, file map and limits: [`docs/geniffy.md`](docs/geniffy.md).

## Demo

Seeded hospital logins are fictional. Patient accounts use Google sign-in; seeded patient emails are reserved `@example.com` addresses, so update Sohini's email in `/admin` to your Google email or create a new patient.

| Hospital | Email | Password |
|---|---|---|
| Northaven Multispeciality Hospital | `reception@northaven.example.com` | `Northaven@2026` |
| Bidhannagar Nursing Home | `frontdesk@bidhannagar.example.com` | `Bidhannagar@2026` |
| Dakshin Kolkata Medical Centre | `helpdesk@dakshin.example.com` | `Dakshin@2026` |

1. Sign in as Northaven and open **Sohini Chatterjee** (`PAT-31E7EE2F`) after requesting access.
2. See the seeded history and the 30-second summary.
3. Start a visit, prescribe amoxicillin and order a CBC: the allergy and repeat-test alerts fire before submitting.
4. The submitted visit is only a pending request. Approve it as the patient in `/patient/requests`, then open the summary as the hospital.
5. Stop a medicine or edit a visit, then ask “What do you remember?” to see memory update with citations.
6. Use “Forget me” to remove the history from PostgreSQL and erase the patient's Geniffy space.

Run `npm run seed` to restore seeded rows, then `npm run memory:sync` with the app running to backfill Geniffy.

## Quick start

**Requirements:** Node.js 20.9+ and npm, plus a Neon PostgreSQL database.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run db:push              # create the tables
npm run seed                 # fictional hospitals, doctors and patients
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Set these in `.env.local` (see [`.env.example`](.env.example)):

| Variable | Purpose |
|---|---|
| `AUTH_SECRET` | Auth.js session signing |
| `AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET` | Patient Google sign-in |
| `NEON_DATABASE_URL`, `NEON_DATABASE_URL_UNPOOLED` | App database and setup scripts |
| `GENIFFY_API_KEY` | Geniffy memory; only read in `src/lib/memory.ts` |
| `MEMORY_PROVIDER` | `auto` (default), `geniffy` or `demo` |
| `ADMIN_LOGIN_ENABLED`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Development-only admin sign-in; never enable in production |

For Google OAuth, add `http://localhost:3000/api/auth/callback/google` as an authorised redirect URI.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run db:push` | Create schema and load the fictional seed data |
| `npm run seed` | Validate and upsert `src/data/seed/*.csv` |
| `npm run db:verify` | Print table row counts |
| `npm run db:reset` | **Dev only, destructive:** drop and rebuild all tables, then seed |
| `npm run memory:sync` | Backfill PostgreSQL visits into Geniffy spaces |

## Project map

```text
src/app/                 pages, layouts and API routes
src/components/          shell, forms, summaries, UI and Antigravity background
src/lib/                 Geniffy memory, repositories, alerts, auth and validation
src/lib/memory.ts        the only file importing the Geniffy SDK
src/data/config.json     static product copy and configuration
src/data/seed/           fictional CSV seed data
db/                      schema.sql and initial.sql indexes
docs/                    architecture, API, Geniffy, fields and demo notes
scripts/                 database and memory-sync scripts
```

The landing page is a full-height transparent hero over a theme-swapped WebGL2 **Antigravity** particle backdrop, followed by live metrics and the product story. The UI uses plain CSS and inline SVG icons; no UI framework or 3D dependency was added.

## Safety and privacy

- Every patient, doctor and hospital in the seed is fictional.
- Patient and hospital identities come from the session and are re-checked on every request.
- Consent is checked before any clinical read or write; missing consent returns `403 FORBIDDEN_CONSENT`.
- Only the hospital that created a visit can edit or delete it.
- No clinical text is logged. Geniffy errors log ids and `requestId` only.
- Google OAuth sends sign-in identity to Google. Geniffy processes approved visit text on its servers.
- Alerts support the doctor's decision; they do not replace it.

## Documentation

| Document | Read it for |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string, used on the server only |
| `GENIFFY_API_KEY` | Geniffy API key, used on the server only |
| `SESSION_SECRET` | Signs the doctor's login session |

## Privacy and safety

- The API key stays on the server and is never committed.
- The doctor's identity and hospital come from the login session. Consent is checked before any patient record or memory is read.
- A patient's consent is required before any record is saved.
- Patients can delete their history at any time, from both PostgreSQL and Geniffy.
- Only synthetic or consented test data is used.
- Text saved to Geniffy is processed by third-party AI models ([details](https://geniffy.com/security)). Voice dictation uses the browser's speech service, which may send audio to its provider.
- Alerts support the doctor's decision and do not replace it. The absence of an alert does not mean a prescription is safe.
