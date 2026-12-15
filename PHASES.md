# CareThread build phases

## Phase 1: Frontend migration (DONE, verified 15 Dec 2026)
- Next.js 16 App Router, TypeScript strict.
- Reference design ported to modular CSS in `src/styles/`.
- Page copy in `src/data/config.json`; seeded demo entities temporarily in `src/data/demo_data_config.json`.
- Typed repository layer backed by an in-memory demo store.
- API route handlers, zod validation and a typed API client.
- Google OAuth via Auth.js plus a development-only demo sign-in.
- Public pages, patient directory, consent gate, profile, visit form and 30-second summary.
- Toastify feedback, theme toggle and responsive layout.
- Verified with `npm run typecheck`, `npm run lint`, `npm run build` and manual checks of sign-in, consent, check, summary, memory, medicine correction and visit creation.


## Phase 2: Database setup (DONE, verified 15 Dec 2026)
- Split static site content into `src/data/config.json` (permanent control file for static app content/configuration). Clinical/dynamic records now come from PostgreSQL, not JSON.
- Added a development-only admin sign-in (tiny nav button + popup) gated by `ADMIN_LOGIN_ENABLED`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD`; it is disabled in production.
Next (teammate-owned) — do the whole DB wireup, not just the SQL files:
- Create the `db/` SQL files and run them in Neon SQL Editor in this order:
  1. `db/schema.sql` — tables, keys, and constraints for hospitals, doctors, patients, consents, visits, medicines, allergies, and tests.
  2. `db/initial.sql` — indexes and any extra setup (extensions/triggers if needed).
  3. `db/seed.sql` — seed only the dynamic entities currently in `src/data/demo_data_config.json`; static copy stays in `src/data/config.json`.
- Verify seeded row counts in Neon after running the files.
- Use `NEON_DATABASE_URL` / `NEON_DATABASE_URL_UNPOOLED` from `.env.local` (never commit real values).
- Wire the whole app to the real database: replace the in-memory demo store with Neon-backed repositories for doctors, hospitals, patients, consents, visits, medicines, allergies, and tests, keeping the existing repository/API interfaces and consent checks.
- `src/data/config.json` remains the permanent control file for static app content/configuration. Clinical/dynamic records must come from PostgreSQL, not JSON.
- After DB read/write is verified end to end, remove the demo data path completely: delete `src/data/demo_data_config.json`, remove `getDemoData()`/`demoDataSchema` usage, delete the in-memory demo store, and grep to confirm no demo JSON imports or demo seed fallbacks remain for clinical data.
- Re-verify with typecheck, lint, build, and manual checks for login, patient list/detail, consent on/off, visit creation, medicine correction, summary, check alerts, history, and forget.

## Phase 3: API hardening (DONE, verified 15 Dec 2026)
- Hardened all non-auth route handlers with a shared `withApi` wrapper: structured request logging (request id, method, route pattern, status, duration, doctor/hospital id, error code only), generic 500/503 error mapping and `x-request-id` response header.
- Added strict JSON body parsing with a 32 KB limit, real calendar-date validation, strict path id validation, strict body schemas (unknown keys rejected) and `limit`/`offset` pagination (1..100, default 50) for `GET /api/patients` and `GET /api/patients/[id]/visits`.
- Kept patient detail UI-friendly (`records: null` without consent) and added consent checks to `POST /api/patients/[id]/check`.
- Medicine PATCH now validates the id, checks consent and returns 404 when the update finds no row.
- Added audit log lines for consent changes and history deletion with ids only, no clinical text.
- Verified with `npm run typecheck`, `npm run lint`, `npm run build`, and manual curl checks covering 401/403/404/400/503, pagination, consent toggling, invalid JSON, oversized body, bad dates, unknown fields, and log privacy.

## Phase 4: Production auth
- Verify Google OAuth in production.
- Add role-based access (admin, doctor, patient).
- Provision doctor and hospital mappings from the database.
- Development demo provider removed entirely; Google OAuth is the only doctor sign-in (dev-only admin sign-in remains for local dashboard access).

## Phase 5: Geniffy memory
- Implement `src/lib/memory.ts` with one space per patient.
- Save visits, correct medicines and forget spaces.
- Use `briefing()` for the 30-second summary and `context()` for "What do you remember?".

## Phase 6: Demo polish
- Voice dictation verification in `en-IN`.
- Prescription photo extraction (stretch).
- Final README, video and submission checklist.
