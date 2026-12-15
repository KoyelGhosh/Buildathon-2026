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

## Phase 2: Database setup (in progress)
Done so far:
- Split static site content into `src/data/config.json`; `src/data/demo_data_config.json` now holds only temporary dynamic demo entities for the migration owner.
- Added a development-only admin sign-in (tiny nav button + popup) gated by `ADMIN_LOGIN_ENABLED`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD`; it is disabled in production.
Next (teammate-owned):
- Create and run the Neon SQL schema/index/seed files, then verify row counts.
- Use `NEON_DATABASE_URL` / `NEON_DATABASE_URL_UNPOOLED` from `.env.local` (never commit real values).
- Replace the in-memory store with Neon-backed repositories.
- Delete `src/data/demo_data_config.json` only after repositories no longer read it.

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
