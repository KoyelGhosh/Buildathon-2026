# Geniffy

Planned for Phase 5. One server-side client, one space per patient: `patient_<id>`. All code will live in `src/lib/memory.ts`. Phase 1 currently uses deterministic demo memory in `src/lib/memory/demo.ts`.

| Function | SDK call | Purpose |
|---|---|---|
| spaceFor | `client.space("patient_" + id)` | isolate the patient |
| remember | `memories.add(text)` | save a visit |
| recall | `briefing({ cue: visitReason })` | history before the summary |
| correct | `memories.list`, then `memories.correct(id, text)` | stopped medicine or new dose |
| ask | `context(question)` | "What do you remember?" |
| forget | `client.forgetSpace("patient_" + id)` | erase the history |

Learning can take up to a minute. Do not block the save request: show "memory updating". Use `sources.wait(source.id)` in tests.

## Visit text
One fact per line, with date and hospital:

    On 2026-12-01 at Demo Hospital A: allergy to penicillin recorded.
    On 2026-12-01 at Demo Hospital A: CBC blood test done.

Briefing text is shown as notes. It never decides an alert.

Phase 4 hook (planned): `remember()` must fire only when a Phase 4 `approval_requests` record is approved and its payload has been inserted into PostgreSQL — never for pending payloads. Patient self-service summary/recall in Phase 5 uses the same per-patient space; cross-hospital recall still only surfaces records the viewing hospital has consent for, because PostgreSQL consent checks run before any memory call.
