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

## Phase 3.5: Phase 4 foundations (DONE)
- DB schema written and applied (`npm run db:push`): `hospitals.email`/`password_hash`, `patients.email` with nullable `age`/`sex`, `approval_requests` table + indexes (see `db/*.sql`). All of it is now read by the Phase 4 account and approval code.
- JWT sessions with per-request DB re-resolution, and scrypt password hash/verify utilities (`src/lib/server/password-hash.ts`, used by hospital login and dev admin sign-in).
- Admin approve/reject queue for pending hospitals in the `/admin` dashboard, plus `/pending` gate mechanics with admin exemption. The queue is now fed by hospital self-registration (Phase 4).
- Hospital-scoped doctor directory CRUD ("Manage doctors" in nav, `/hospital/doctors`): doctors are directory names only, no login identity.

## Phase 4: Patient and hospital accounts, patient-approved records (DONE, verified 16 Dec 2026)
- Status: done. PostgreSQL remains the exact record and alerts stay code-decided from it. Verified with `npm run typecheck`, `npm run lint`, `npm run build`, `npm run db:push` and a 36-check HTTP smoke test against the dev server covering every "Done when" bullet below.
- Session principals: `patient` (Google only; own profile, own summary, own request inbox, own granted-hospitals list; never another patient's data) and `hospital` (email+password account, not a doctor). `admin` stays unchanged. Refactor the doctor-session surface to hospital/patient resolution (pending gate + admin exemption preserved).
- Hospital registration: public form (hospital name, contact email, password) created as pending; password scrypt-hashed; duplicate email rejected. Feeds the existing admin queue.
- Hospital login: email + password only. Unapproved hospitals land on `/pending` (update its copy to registration wording). No username login, no hospital Google login.
- Seeded hospitals intentionally have no login credentials — registering a fresh hospital is the demo path. Do not add seeded passwords.
- Patient Google login resolves by email: existing patient reused, unknown email auto-creates the patient (generated id, null age/sex until completed on the profile page). Delete `ensureDoctorForGoogleLogin`; Google no longer provisions doctors. Patient sessions fail closed on every hospital API.
- Patient pages: own profile (edit name/age/sex/summary, email read-only), own summary, request inbox, granted hospitals with revoke. Patients can revoke consent anytime; already-approved records stay.
- Approval workflow on `approval_requests`: hospital without consent clicks "Request access" → patient approves → consent granted, rejects → nothing changes. Hospital submits a visit → stored as pending `record` request, nothing inserted; patient approves → visit (with medicine/test/allergies) created via existing visit creation and consent granted if missing; rejects → nothing created. Duplicate pending request for same patient+hospital+kind → `409`.
- Visit form picks the attending doctor from the hospital's directory (existing Manage-doctors CRUD); the picked doctor is attribution only.
- Only a visit's creator hospital may edit/delete it and its medicines; other consented hospitals get read-only history.
- Login page splits into patient (Google) and hospital (email+password) panels, linking to registration.
- Done when: register → admin approve → hospital login works; wrong password and unapproved login refused; Google creates the patient once and reuses the row; access and visit approval round-trips work (reject inserts nothing); non-creator hospital edit/delete refused; patient blocked from hospital routes and other patients' pages; consent revoke re-locks a hospital; typecheck/lint/build clean.
- Delivered surface: hospital APIs under `requireApiHospital` (`/api/patients*`, `/api/hospital/*`, `/api/visits/[id]`, `/api/medicines/[id]`); patient APIs under `requireApiPatient` (`/api/patient/*`); `POST /api/patients/[id]/visits` now creates a pending `record` request (`201 {requestId,status}`) instead of inserting; `PUT /api/patients/[id]/consent` and `ensureDoctorForGoogleLogin` deleted; partial unique index on pending `(patient_id, hospital_id, kind)` added in `db/schema.sql` + `db/initial.sql`.
- Non-goals: Geniffy wiring (Phase 5 — may only remember approved records), password reset/recovery, email verification, patient password login, hospital Google login, doctor logins of any kind, changing admin sign-in/dashboard behaviour.

## Phase 5: Geniffy memory (NEXT)
- Status: not started. Phase 4 is complete; this is the current phase.
- Implement `src/lib/memory.ts` with one space per patient.
- Save visits, correct medicines and forget spaces.
- Use `briefing()` for the 30-second summary and `context()` for "What do you remember?".

## Phase 6: Demo polish (planned)
- Voice dictation verification in `en-IN`.
- Prescription photo extraction (stretch).
- Final README, video and submission checklist.
