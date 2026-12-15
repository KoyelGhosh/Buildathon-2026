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
- Created the `db/` SQL files and ran them against Neon in this order (same files can be pasted into the Neon SQL Editor, or run with `npm run db:push`):
  1. `db/schema.sql` — tables, keys, and constraints for hospitals, doctors, patients, consents, visits, medicines, allergies, and tests.
  2. `db/initial.sql` — indexes for hospital/doctor/patient/visit lookups and lower(email) doctor lookup. No extensions or triggers needed.
  3. `db/seed.sql` — seeds only the dynamic demo entities formerly in `src/data/demo_data_config.json` (now deleted); static copy stays in `src/data/config.json`. All inserts are idempotent (`ON CONFLICT`), so re-running restores seeded rows without touching app-created rows. `VIS-003`/`VIS-004` were reconstructed because the old demo medicines/tests referenced them without defining them.
- Verified seeded row counts in Neon after running the files: hospitals 2, doctors 2, patients 3, consents 6, visits 4, medicines 5, allergies 2, tests 4 (`npm run db:verify` re-checks).
- Wired the whole app to the real database with `@neondatabase/serverless` raw SQL (chosen over Drizzle/`pg` for this phase: `db/*.sql` stays the single source of truth and the HTTP driver suits serverless): Neon-backed repositories for doctors, hospitals, patients, consents, visits, medicines, allergies, and tests in `src/lib/repositories/`, keeping the existing repository/API interfaces and consent checks. App uses pooled `NEON_DATABASE_URL` from `.env.local`; setup scripts use `NEON_DATABASE_URL_UNPOOLED`. DATE/TIMESTAMPTZ values are mapped back to the `YYYY-MM-DD`/ISO strings the API already used.
- Removed the demo data path completely: deleted `src/data/demo_data_config.json`, removed `getDemoData()`/`demoDataSchema`, deleted the in-memory demo store (`src/lib/server/demo-store.ts`), and grep confirms no demo JSON imports or demo seed fallbacks remain for clinical data in `src/`.
- Re-verified with typecheck, lint, build, and manual checks against the running app for login, patient list/detail, consent on/off, visit creation, medicine correction, summary, check alerts, history, and forget — including persistence of a created visit across a dev-server restart. Demo data was re-seeded afterwards so counts are back to the seed values above.

## Phase 3: API hardening
- Harden every route handler against the database.
- Add pagination, consistent error codes and request logging without clinical text.
- Add integration checks for consent enforcement.

## Phase 4: Production auth
- Verify Google OAuth in production.
- Add role-based access (doctor, admin, patient).
- Provision doctor and hospital mappings from the database.
- Remove the development demo provider from deployment config.

## Phase 5: Geniffy memory
- Implement `src/lib/memory.ts` with one space per patient.
- Save visits, correct medicines and forget spaces.
- Use `briefing()` for the 30-second summary and `context()` for "What do you remember?".

## Phase 6: Demo polish
- Voice dictation verification in `en-IN`.
- Prescription photo extraction (stretch).
- Final README, video and submission checklist.
