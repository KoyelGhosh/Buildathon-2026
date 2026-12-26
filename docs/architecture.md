# Architecture

## Flow

```
Browser
  │
  ▼
App Router page ──► Auth.js session ──► patient/doctor principal lookup
  │                                      │
  │                                      ▼
  │                                  consent check (doctor routes)
  ▼                                      │
Server component ──► repository layer ◄──┘
                          │
                          ▼
                  Neon PostgreSQL
                  (db/*.sql schema + src/data/seed CSVs, persists)
```

API mutations follow the same path: route handler, principal check (`requireApiDoctor` / `requireApiPatient` / admin helpers), consent check where clinical data is involved, zod validation, repository update, then `router.refresh()` on the client. In v5 the only clinical writers are patients (own record) and the dev-only admin dashboard; doctors are read-only.

Phase 2 kept the repository and route interfaces and replaced the in-memory store with Neon-backed repositories (`@neondatabase/serverless` raw SQL; `db/*.sql` is the schema source of truth). Phase 4 added patient and staff accounts; v5 removes the hospital entity and approval-request workflow (patients enter every record themselves, hospitals are free-text `hospital_name` on visits, doctors are admin-approved email+password viewers). Phase 5 connects Geniffy as the memory layer (`src/lib/memory.ts`, `src/lib/memory-sync.ts`) with the deterministic demo memory kept as fallback (`MEMORY_PROVIDER`). Phase 5.5 adds `briefingFull()` parts to summaries, `profile()` cards on the patient pages, patient-own `export()` download and the `en-IN`/`bn-IN` dictation toggle. PostgreSQL stays the exact record and alerts stay code-decided from it.

## Folders

```
src/app/                   pages, layouts and app/api route handlers
src/components/            shell, auth, patients, patient (portal), visits, summary and UI primitives
src/data/                  config.json: static site content (permanent control file); seed/: curated fictional CSV seed
db/                        schema.sql, initial.sql (indexes)
scripts/db-run.mjs         runs db/*.sql and validates/upserts src/data/seed/*.csv against Neon (npm run db:push / seed / db:verify)
scripts/memory-sync.mjs    calls the dev-only sync route (npm run memory:sync)
src/lib/config/            zod schema, types and validated config loader
src/lib/repositories/      doctors, patients, clinical data (async, Neon-backed)
src/lib/server/            Neon client (db.ts, pooled URL), dev admin auth and scrypt password hashing
src/lib/hospital.ts        free-text hospital helpers (label, per-date/test lookup)
src/lib/memory.ts          Geniffy SDK wrapper: save, briefingFull parts, ask, profile, export, delete visit source, forget space, fallback
src/lib/memory-sync.ts     visit re-add after medicine/visit edits and the seeded-history backfill
src/lib/memory/            deterministic demo memory, profile and export fallback
src/lib/client/dictation.ts Web Speech API wrapper (en-IN / bn-IN lang only)
src/lib/alerts.ts          allergy and repeat-test rules
src/lib/summary.ts         builds the summary from records
src/lib/validation.ts      zod request schemas
src/lib/session.ts         session-to-principal resolution (patient / doctor / admin)
src/lib/api-helpers.ts     principal, consent and error helpers
src/lib/api-client.ts      typed browser fetch wrapper
src/styles/                ported design system and page CSS
src/auth.ts                Auth.js configuration
```

## Auth and consent

- Auth.js has two account providers plus the dev-only admin provider.
- **Patients** sign in with the email + password stored on their `patients` row (`patient` Credentials provider, scrypt hash in `patients.password_hash`; seeded patients use `Patient@2026`) or with Google when OAuth is configured: the Google account email resolves to a `patients` row, and an unknown email creates a patient with name + email only (age/sex stay null until the patient fills in `/patient`). Patient pages and APIs never accept another patient's id; they use the session email. Patients own and edit their entire record (visits, medicines, allergies, tests), choose which doctors may view it on `/patient/doctors`, read their own summary and ask their own memory questions.
- **Doctors** self-register at `/register` (name, department, email, password) and sign in with the `doctor` Credentials provider (email + password, scrypt hash stored in `doctors.password_hash`). New accounts start unapproved; `/pending` is shown and every doctor API returns `403 PENDING_APPROVAL` until an admin approves (or rejects) them in `/admin`. Doctors are read-only viewers: `/patients` and `/patients/[id]` list and show only patients whose `consents(patient_id, doctor_id)` row is granted, and every doctor API re-checks consent. Doctors never see the summary ask box or write clinical data.
- **Admin** is a separate development-only credentials provider, enabled only outside production when `ADMIN_LOGIN_ENABLED=true`, `ADMIN_USERNAME` is set, and `ADMIN_PASSWORD` is set. It signs in as the primary doctor row with an admin role marker and opens `/admin` (doctor approvals, doctors/patients/consents CRUD, clinical table maintenance). Admin clinical routes act through the impersonated doctor and re-check consent; admin does not bypass consent.
- The session stores identity only. The patient/doctor is re-resolved from the data layer on every request, so database changes apply without re-login.
- Consent is `consents(patient_id, doctor_id, granted)` and is granted/revoked by the patient. A doctor without granted consent gets `403 FORBIDDEN_CONSENT` before any patient read. Revoking consent takes effect immediately; existing records stay in PostgreSQL.

## Data

- `src/data/config.json` is the permanent source for static site content and configuration: meta, brand, theme, navigation, footer, common/page copy, memory templates, alert rules, and features.
- Clinical/dynamic records live in Neon PostgreSQL: `doctors`, `patients`, `consents`, `visits`, `medicines`, `allergies`, `tests` (`db/schema.sql`). There is no hospital table and no `approval_requests`: hospital is the free-text `visits.hospital_name`; medicines, allergies and tests have no hospital column. Fictional demo rows are seeded from `src/data/seed/*.csv` (one CSV per table; `scripts/db-run.mjs` validates headers, id formats, foreign links, consent coverage and doctor scrypt hashes, then upserts by id). `npm run seed` restores/updates the seeded rows without deleting app-created rows. The former `demo_data_config.json`, `db/seed.sql` and in-memory demo store were deleted; there is no JSON fallback for clinical data. Seeded doctors and patients have fictional email+password credentials in `doctors.csv` / `patients.csv` (raw password beside the stored `password_hash`; all seeded doctors use `Doctor@2026`, all seeded patients use `Patient@2026`), so you can sign in as any seeded patient or doctor directly; Google sign-in can also create/use a patient account by email.
- `src/lib/config/load.ts` validates the site JSON with zod and is server-only. `getConfig()` returns static content only.
- Client components receive copy as props; they do not import the JSON directly.
- `src/lib/server/db.ts` is the server-only Neon client (pooled `NEON_DATABASE_URL`) plus DATE/TIMESTAMPTZ-to-string mapping. Repository functions are async; consent is checked in `src/lib/session.ts` / `src/lib/api-helpers.ts` before any patient read or write. Alerts and summaries stay pure functions of the records; hospital display names come from the free-text visit fields via `src/lib/hospital.ts`.

## Environment

```
AUTH_URL=
AUTH_SECRET=
AUTH_GOOGLE_CLIENT_ID=
AUTH_GOOGLE_CLIENT_SECRET=
AUTH_GOOGLE_REDIRECT_URI=
PRODUCTION=false
ADMIN_LOGIN_ENABLED=false
ADMIN_USERNAME=
ADMIN_PASSWORD=
NEON_DATABASE_URL=
NEON_DATABASE_URL_UNPOOLED=
GENIFFY_API_KEY=
OPENROUTER_API_KEY=
OPENROUTER_MODEL=
```

`AUTH_*` and the dev-only admin variables drive sign-in; `PRODUCTION=true` additionally hides developer-only explanatory UI copy. `NEON_DATABASE_URL` (pooled) is used by the app; `NEON_DATABASE_URL_UNPOOLED` (direct) is used only by `scripts/db-run.mjs` setup. `GENIFFY_API_KEY` is read only in `src/lib/memory.ts`; `MEMORY_PROVIDER=auto|geniffy|demo` selects Geniffy, forced Geniffy, or the local demo fallback.

`AUTH_URL` is the public origin: `http://localhost:3000` locally and `https://your-domain.com` in production. It must match the Google Cloud authorized redirect URI. `AUTH_GOOGLE_REDIRECT_URI` is kept as a reference value; Auth.js derives the actual callback from `AUTH_URL`.

## Known limits

- Fictional test data only.
- Geniffy memory is eventually consistent (learning takes seconds to a minute) and admin dashboard clinical edits do not sync to Geniffy (use the patient portal for edits that should update memory).
- Mutations persist in PostgreSQL; re-seeding restores seeded demo rows but does not delete app-created rows. Run `npm run memory:sync` after seeding/resetting to backfill Geniffy.
- UI copy is English only; Bengali and English are supported for voice dictation (`en-IN`/`bn-IN`) and Bengali text is stored verbatim. Full UI translation remains future work.
- No automated test suite, by request.
- v5 changes the schema destructively for old v4 databases: `db/schema.sql` drops `approval_requests` and `hospitals` and drops the old `hospital_id`/`doctor_id` columns before adding the v5 ones. Existing v4 visits lose their hospital foreign key; seed the v5 CSVs (`npm run db:reset`) for a clean demo state.

## Optional LLM helper (OpenRouter)

Phase 7 adds a narrowly scoped, optional helper in `src/lib/summary.ts` (`assistQuestion`): when `OPENROUTER_API_KEY` is set, it asks OpenRouter (default `openrouter/auto`, override with `OPENROUTER_MODEL`) to interpret a "What do you remember?" question and propose up to four answer-specific follow-up questions from a compact record context (allergies, active medicines, recent test names/dates, last-visit reason/diagnosis; no patient name). It runs in parallel with Geniffy `ask()`. It is used only on the patient's own summary (doctors have no summary/ask surface).

- The answer itself always comes from Geniffy (or the deterministic fallback), never from OpenRouter.
- Its output is never saved to PostgreSQL or Geniffy.
- Missing key, `features.llmAssist: false` in `src/data/config.json`, HTTP error, timeout (6 s) or invalid JSON silently returns null, so deterministic suggested questions/Geniffy answers keep working.
- The patient memory ask endpoint throttles to 15 questions/minute per patient (`429 RATE_LIMITED`), using an in-process map in `src/lib/api-helpers.ts`.
- Errors log only `{ type: "llm_error", op, status }` with no question or record text.
- Alerts stay in `src/lib/alerts.ts`; nothing here decides an alert.
- Going further (wording the summary with an LLM, free-form chat) should follow the same rule: keep it behind `src/lib/summary.ts`, never save its output, keep the code-built summary as fallback, and disclose the provider.
