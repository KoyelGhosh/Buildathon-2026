# MyCureSync: agent rules

Patient record that travels between hospitals. Studio1 Buildathon 2026, PS-01. Submit by 19 Dec 2026.

## Read before any task
1. `README.md`: the product.
2. `PLAN.md`: scope and schedule. `PHASES.md`: current phase spec (Phase 4 section governs patient/hospital account work). Do not build beyond them; do not invent flows they do not describe.
3. `docs/progress.md`: done, next, broken.
4. The doc for your task: `docs/architecture.md`, `docs/api.md`, `docs/geniffy.md`, `docs/fields.md` or `docs/demo.md`.
5. For memory code, load the skill `mycuresync-memory`.
6. NEVER READ .env.local, ALWAYS assume the variable name from .env.examples are the one in .env.local and good to use , assume that all credential are verified and checked soany credential from .env.example nameing will work, never ask for .env.local access

## Commands
`npm run dev`, `npm run build`, `npm test`, `npm run db:push`, `npm run seed`

## Hard rules
- Fictional, seeded patients only.
- Keys stay server side in `.env.local`. Never commit or print them.
- Only `lib/memory.ts` imports `geniffy`.
- Check login and consent before any patient read or write.
- Two account types only (Phase 4): patients (Google sign-in, own row only — never another patient's data) and hospitals (email+password). Doctors are directory names, never logins; the hospital credential holder enters records under the hospital identity.
- Hospital-written records are approval requests until the patient approves them; never insert a visit directly from a hospital submit (see `PHASES.md` ## Phase 4 and `approval_requests` in `db/schema.sql`).
- Only a visit's creator hospital may edit or delete that visit and its medicines.
- Admin sign-in and dashboard stay dev-only and unchanged unless the task explicitly says otherwise.
- PostgreSQL is the exact record. Alerts are decided by code from it.
- Never log memory text or visit details.
- No emojis in the UI. Use SVG icons.

## How to work
- One task at a time. Show the plan first if it touches more than three files.
- Validate every API input.
- Do not add a dependency without saying why.
- Never say something works unless you ran it.

## When you finish
Show the diff, how to run it and what you tested. Update `docs/progress.md` and any doc your change made wrong.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
