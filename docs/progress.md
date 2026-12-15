# Progress

## Done
- Plan and docs.
- Phase 1 frontend migration: Next.js 16 App Router app under `src/`.
- Reference design ported to modular CSS, no Tailwind.
- Page copy/site configuration moved into `src/data/config.json`; seeded demo entities temporarily remain in `src/data/demo_data_config.json`.
- Typed config schema and repository layer, currently backed by an in-memory demo store.
- Development-only admin sign-in added as a tiny nav button with popup form behind `ADMIN_LOGIN_ENABLED` / `ADMIN_USERNAME` / `ADMIN_PASSWORD`; it is disabled in production and does not bypass patient consent.
- API route handlers with zod validation and typed API client.
- Auth.js Google OAuth plus a development-only demo provider.
- Login, overview, patient directory, consent gate, patient profile, visit form and summary.
- Deterministic allergy and repeat-test alerts, medicine correction, demo memory and "Forget me".
- Toastify feedback, theme toggle and responsive layout.
- Installed the CareThread v2 logo and favicon/PWA asset set in `public/`; sidebar brand, login lockup, metadata, manifest, Open Graph and theme colour now use the shared brand assets.
- Verified with `npm run typecheck`, `npm run lint`, `npm run build` and manual API checks.

## Next
- Phase 2 (teammate-owned): create/run Neon SQL, verify seeded row counts, wire repositories to Neon, then delete `src/data/demo_data_config.json`.
- Phase 3: harden API routes and add consent-enforcement integration checks.
- Phase 4: verify production Google OAuth and role-based access.
- Phase 5: implement `src/lib/memory.ts` with Geniffy.

## Broken or unsure
- No database SQL has been created/run by this branch yet. Mutations are still in-memory and reset when the dev server restarts.
- Admin sign-in is dev-only. Set `ADMIN_LOGIN_ENABLED=true`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` in `.env.local`, then restart the dev server; `.env.example` contains placeholders only.
- No Geniffy integration yet. "What do you remember?" uses deterministic demo memory.
- Google OAuth is not configured locally; the development demo provider is enabled through `.env.local`.
- No automated tests, by request. Verification is typecheck, lint, build and manual checks.
