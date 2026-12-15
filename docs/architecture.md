# Architecture

## Flow

```
Browser
  │
  ▼
App Router page ──► Auth.js session ──► doctor/hospital lookup
  │                                      │
  │                                      ▼
  │                                  consent check
  ▼                                      │
Server component ──► repository layer ◄──┘
                          │
                          ▼
                  Neon PostgreSQL
                  (db/*.sql schema + seed, persists)
```

API mutations follow the same path: route handler, session check, consent check where clinical data is involved, zod validation, repository update, then `router.refresh()` on the client.

Phase 2 kept the repository and route interfaces and replaced the in-memory store with Neon-backed repositories (`@neondatabase/serverless` raw SQL; `db/*.sql` is the schema source of truth). Phase 5 will replace the deterministic demo memory with Geniffy.

## Folders

```
src/app/                   pages, layouts and app/api route handlers
src/components/            shell, auth, patients, visits, summary and UI primitives
src/data/                  config.json: static site content (permanent control file)
db/                        schema.sql, initial.sql (indexes), seed.sql (fictional demo data)
scripts/db-run.mjs         runs db/*.sql against Neon (npm run db:push / seed / db:verify)
src/lib/config/            zod schema, types and validated config loader
src/lib/repositories/      doctors, patients and clinical data access (async, Neon-backed)
src/lib/server/            Neon client (db.ts, pooled URL) and dev admin auth
src/lib/memory/            deterministic demo memory
src/lib/alerts.ts          allergy and repeat-test rules
src/lib/summary.ts         builds the summary from records
src/lib/validation.ts      zod request schemas
src/lib/session.ts         session-to-doctor resolution
src/lib/api-helpers.ts     auth, consent and error helpers
src/lib/api-client.ts      typed browser fetch wrapper
src/styles/                ported design system and page CSS
src/auth.ts                Auth.js configuration
```

## Auth and consent

- Current (pre-Phase-4): Auth.js uses Google OAuth as the only doctor sign-in. Unknown Google accounts are auto-provisioned as unapproved doctors (pending admin approval); Google sign-in without an email redirects to `/login?error=not-provisioned`.
- Phase 4 (planned, see `PHASES.md` ## Phase 4): Google sign-in becomes patient-only (resolve-or-create patient by email; `ensureDoctorForGoogleLogin` deleted). Hospitals register by form and log in with email + password (Credentials provider, scrypt via `src/lib/server/password-hash.ts`, JWT session); unapproved hospitals land on `/pending`. Doctors are directory names only — every session principal is a patient, a hospital, or admin.
- A separate development-only admin credentials provider is enabled only outside production when `ADMIN_LOGIN_ENABLED=true`, `ADMIN_USERNAME` is set, and `ADMIN_PASSWORD` is set. The nav shows a tiny Admin button with a popup form; it signs in as the primary doctor row with an admin role marker and does not bypass hospital consent. Unchanged in Phase 4.
- The session stores identity only. The patient/hospital is re-resolved from the data layer on every request, so database changes apply without re-login.
- Patient history reads and writes require consent for the signed-in hospital. A missing consent returns `403 FORBIDDEN_CONSENT`. Until Phase 4, the doctor toggles their own hospital's consent on the patient's behalf; Phase 4 makes consent patient-granted via `approval_requests` (access approvals write `consents`; record approvals execute the stored visit payload). Only a visit's creator hospital may edit/delete it.

## Data

- `src/data/config.json` is the permanent source for static site content and configuration: meta, brand, theme, navigation, footer, common/page copy, memory templates, alert rules, and features.
- Clinical/dynamic records live in Neon PostgreSQL: hospitals, doctors, patients, consents, visits, medicines, allergies, tests, and (Phase 4) approval_requests (`db/schema.sql`). Fictional demo rows are seeded by `db/seed.sql` (idempotent `ON CONFLICT` inserts; `npm run seed` restores them). The former `demo_data_config.json` and in-memory demo store were deleted in Phase 2; there is no JSON fallback for clinical data.
- `src/lib/config/load.ts` validates the site JSON with zod and is server-only. `getConfig()` returns static content only.
- Client components receive copy as props; they do not import the JSON directly.
- `src/lib/server/db.ts` is the server-only Neon client (pooled `NEON_DATABASE_URL`) plus DATE/TIMESTAMPTZ-to-string mapping. Repository functions are async and keep their Phase 1 names/signatures; consent is checked in `src/lib/session.ts` / `src/lib/api-helpers.ts` before any patient read or write. Alerts and summaries stay pure functions of the records plus a hospital-name map fetched once by the caller.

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
```

`AUTH_*` and the dev-only admin variables drive sign-in; `PRODUCTION=true` additionally hides developer-only explanatory UI copy. `NEON_DATABASE_URL` (pooled) is used by the app; `NEON_DATABASE_URL_UNPOOLED` (direct) is used only by `scripts/db-run.mjs` setup. The Geniffy variable is reserved for Phase 5.

`AUTH_URL` is the public origin: `http://localhost:3000` locally and `https://your-domain.com` in production. It must match the Google Cloud authorized redirect URI. `AUTH_GOOGLE_REDIRECT_URI` is kept as a reference value; Auth.js derives the actual callback from `AUTH_URL`.

## Known limits

- Fictional test data only.
- No Geniffy integration yet.
- Mutations persist in PostgreSQL; re-seeding restores seeded demo rows but does not delete app-created rows.
- English only. PS-01 lists Bengali and English as a must-have.
- No automated test suite in Phase 1, by request.

## Adding an LLM later

Not built now. When added:

- It goes behind `src/lib/summary.ts`, so routes and screens do not change.
- Input: the records and the briefing inside `<memory>` tags, as notes.
- It only words the summary. Alerts stay in `src/lib/alerts.ts`.
- Its output is never saved to PostgreSQL or Geniffy.
- If it fails, show the code-built summary.
- Add `LLM_API_KEY` to `.env.example` and tell users their text goes to that provider.
