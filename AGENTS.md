# CareThread: agent rules

Patient record that travels between hospitals. Studio1 Buildathon 2026, PS-01. Submit by 19 Dec 2026.

## Read before any task
1. `README.md`: the product.
2. `PLAN.md`: scope and schedule. Do not build beyond it.
3. `docs/progress.md`: done, next, broken.
4. The doc for your task: `docs/architecture.md`, `docs/api.md`, `docs/geniffy.md`, `docs/fields.md` or `docs/demo.md`.
5. For memory code, load the skill `carethread-memory`.

## Commands
`npm run dev`, `npm run build`, `npm test`, `npm run db:push`, `npm run seed`

## Hard rules
- Fictional, seeded patients only.
- Keys stay server side in `.env.local`. Never commit or print them.
- Only `lib/memory.ts` imports `geniffy`.
- Check login and consent before any patient read or write.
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
