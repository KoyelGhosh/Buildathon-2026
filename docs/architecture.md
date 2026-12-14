# Architecture

## Flow
    Browser -> route handler -> login check -> consent check
      save: PostgreSQL, then Geniffy
      read: records from PostgreSQL + briefing() from Geniffy -> summary and alerts

## Folders
    app/             pages and app/api route handlers
    components/      UI
    lib/db/          Drizzle schema and Neon connection
    lib/auth.ts      session and requireConsent
    lib/memory.ts    all Geniffy code
    lib/alerts.ts    allergy and repeat-test rules
    lib/summary.ts   builds the summary from records
    scripts/seed.ts  fictional data

## Environment
    DATABASE_URL=
    GENIFFY_API_KEY=
    SESSION_SECRET=

## Known limits
- Test data only.
- The doctor records consent and deletion on the patient's behalf.
- English only. PS-01 lists Bengali and English as a must-have.

## Adding an LLM later
Not built now. When added:
- It goes behind `lib/summary.ts`, so routes and screens do not change.
- Input: the records and the briefing inside `<memory>` tags, as notes.
- It only words the summary. Alerts stay in `lib/alerts.ts`.
- Its output is never saved to PostgreSQL or Geniffy.
- If it fails, show the code-built summary.
- Add `LLM_API_KEY` to `.env.example` and tell users their text goes to that provider.
