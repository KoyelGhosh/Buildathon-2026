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
                  in-memory demo store
                  (JSON seed, resets on restart)
```

API mutations follow the same path: route handler, session check, consent check where clinical data is involved, zod validation, repository update, then `router.refresh()` on the client.

Phase 2 keeps the repository and route interfaces but replaces the in-memory store with Neon-backed repositories. Phase 5 replaces the deterministic demo memory with Geniffy.

## Folders

```
src/app/                   pages, layouts and app/api route handlers
src/components/            shell, auth, patients, visits, summary and UI primitives
src/data/                  demo_data_config.json: page copy and seeded data
src/lib/config/            zod schema, types and validated config loader
src/lib/repositories/      doctors, patients and clinical data access
src/lib/server/            in-memory demo store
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

- Auth.js uses Google OAuth. A development-only credentials provider signs in as the first seeded doctor when `DEMO_AUTH_ENABLED=true` and the app is not in production.
- Unknown Google emails are refused with `/login?error=not-provisioned`.
- The session stores identity only. The doctor and hospital are re-resolved from the data layer on every request, so database changes apply without re-login.
- Patient history reads and writes require consent for the signed-in doctor's hospital. A missing consent returns `403 FORBIDDEN_CONSENT`.
- The doctor records consent and deletion on the patient's behalf for this prototype.

## Data

- `src/data/demo_data_config.json` is the single source for copy and seeded hospitals, doctors, patients, consents, visits, medicines, allergies, tests, alert rules and memory templates.
- `src/lib/config/load.ts` validates the JSON with zod and is server-only.
- Client components receive copy as props; they do not import the JSON directly.
- `src/lib/server/demo-store.ts` deep-clones the seed into `globalThis.__carethreadDemoStore`. Mutations are in-memory and reset on server restart.

## Environment

```
AUTH_URL=
AUTH_SECRET=
AUTH_GOOGLE_CLIENT_ID=
AUTH_GOOGLE_CLIENT_SECRET=
AUTH_GOOGLE_REDIRECT_URI=
DEMO_AUTH_ENABLED=true
NEON_DATABASE_URL=
NEON_DATABASE_URL_UNPOOLED=
GENIFFY_API_KEY=
```

Only `AUTH_*` and `DEMO_AUTH_ENABLED` are used in Phase 1. Neon and Geniffy variables are reserved for later phases.

`AUTH_URL` is the public origin: `http://localhost:3000` locally and `https://your-domain.com` in production. It must match the Google Cloud authorized redirect URI. `AUTH_GOOGLE_REDIRECT_URI` is kept as a reference value; Auth.js derives the actual callback from `AUTH_URL`.

## Known limits

- Fictional test data only.
- No database or Geniffy integration yet.
- In-memory mutations reset when the server restarts.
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
