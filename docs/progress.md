# Progress

## Done
- Plan and docs.
- Phase 1 frontend migration: Next.js 16 App Router app under `src/`.
- Reference design ported to modular CSS, no Tailwind.
- Page copy/site configuration moved into `src/data/config.json` (permanent static control file).
- Typed config schema and repository layer.
- Development-only admin sign-in added as a tiny nav button with popup form behind `ADMIN_LOGIN_ENABLED` / `ADMIN_USERNAME` / `ADMIN_PASSWORD`; it is disabled in production and does not bypass patient consent.
- API route handlers with zod validation and typed API client.
- Auth.js Google OAuth plus a development-only demo provider.
- Login, overview, patient directory, consent gate, patient profile, visit form and summary.
- Deterministic allergy and repeat-test alerts, medicine correction, demo memory and "Forget me".
- Toastify feedback, theme toggle and responsive layout.
- Installed the CareThread v2 logo and favicon/PWA asset set in `public/`; sidebar brand, login lockup, metadata, manifest, Open Graph and theme colour now use the shared brand assets.
- Verified with `npm run typecheck`, `npm run lint`, `npm run build` and manual API checks.
- Phase 2 database setup: `db/schema.sql`, `db/initial.sql`, `db/seed.sql` created and run against Neon; seeded counts verified (hospitals 2, doctors 2, patients 3, consents 6, visits 4, medicines 5, allergies 2, tests 4).
- Repositories rewired to Neon-backed async queries (`@neondatabase/serverless`, pooled `NEON_DATABASE_URL`); `npm run db:push` runs the SQL files, `npm run seed` re-seeds, `npm run db:verify` prints counts.
- Demo data path removed: `src/data/demo_data_config.json`, `getDemoData()`/`demoDataSchema` and the in-memory demo store deleted; no clinical demo-JSON imports remain in `src/`.
- `.env.example` scrubbed to placeholders; real values live only in gitignored `.env.local`.
- Phase 2 verified end to end against the running app: login, patient list/detail, consent on/off (403 without consent), visit creation, medicine correction, summary, allergy + repeat-test check alerts, memory answer, persistence across a dev-server restart, and "Forget me"; demo data re-seeded afterwards.

## Next
- Phase 2 (teammate-owned): create `db/schema.sql`, `db/initial.sql`, and `db/seed.sql`, run them in that order in Neon SQL Editor, verify seeded row counts, wire all repositories to Neon, keep `src/data/config.json` for static app content, then remove `src/data/demo_data_config.json` and the in-memory demo store.
- Phase 3: harden API routes and add consent-enforcement integration checks.
- Phase 4: verify production Google OAuth and role-based access.
- Phase 5: implement `src/lib/memory.ts` with Geniffy.

## Broken or unsure
- The app now requires `NEON_DATABASE_URL` (and the setup scripts `NEON_DATABASE_URL_UNPOOLED`) in `.env.local`. With no database URL set, patient/clinical pages and APIs fail instead of falling back to demo JSON — that fallback was removed on purpose in Phase 2.
- Re-running `npm run seed` restores seeded rows but does not delete app-created visits/medicines; use "Forget me" or reset the Neon branch for a pristine demo.
- VIS-003/VIS-004 were reconstructed for PAT-102/PAT-103 during seeding (their medicines/tests referenced visits that were never defined in the old demo JSON). Their reason/diagnosis text is inferred from those rows.
- Secrets that were present in `.env.example` were removed from that file; rotate the Neon, Google, Geniffy and admin credentials if that file was ever committed or shared.
- Admin sign-in is dev-only. Set `ADMIN_LOGIN_ENABLED=true`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` in `.env.local`, then restart the dev server; `.env.example` contains placeholders only.
- No Geniffy integration yet. "What do you remember?" uses deterministic demo memory.
- Google sign-in only works for emails provisioned as doctors in the `doctors` table (`db/seed.sql`); locally use the development demo sign-in.
- No automated tests, by request. Verification is typecheck, lint, build and manual checks.
