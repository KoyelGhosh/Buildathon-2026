# Geniffy

Phase 5 connects [Geniffy](https://geniffy.com) as CareThread's memory layer. One server-side client per process, one space per patient: `patient_<id>` (`memory.spacePrefix` in `src/data/config.json`). `src/lib/memory.ts` is the only file that imports the `geniffy` SDK. `src/lib/memory/demo.ts` stays as the deterministic fallback built from PostgreSQL.

| Function | Where | SDK call | Purpose |
|---|---|---|---|
| `spaceForPatient` / `rememberVisit` | `src/lib/memory.ts` | `client.space("patient_" + id)`, `setPerson(name)`, `memories.add({ text, title, externalId, saidAt, timezone, labels })` | Save one approved visit as one source (`externalId: "visit-" + visitId`) |
| `recallBriefing` | `src/lib/memory.ts` | `briefing({ cue })` | "From memory" notes block in the 30-second summary |
| `askPatientMemory` | `src/lib/memory.ts` | `ask(question)` | "What do you remember?" answer plus the memories it rests on as citations |
| `syncVisitMemory` / `syncAllMemory` | `src/lib/memory-sync.ts` | `memories.add()` under the same `externalId` | Re-add a visit after correction/edit; backfill seeded history |
| `forgetVisit` | `src/lib/memory.ts` | `sources.delete({ externalId })` | Remove a deleted visit's source |
| `forgetPatientMemory` | `src/lib/memory.ts` | `forgetSpace("patient_" + id)` | "Forget me": erase the whole space |

## Where it runs

- Save: only after the patient approves a `record` request (`POST /api/patient/requests/[id]/decide`) and `createVisit` has inserted into PostgreSQL. Pending or rejected requests write nothing to either store.
- Correct: `PATCH /api/medicines/[id]` re-adds the parent visit under the same `visit-<id>` `externalId` with regenerated fact text. Geniffy updates that source and retracts facts that no longer hold.
- Edit/delete visit: `PATCH /api/visits/[id]` re-adds the same source; `DELETE /api/visits/[id]` deletes the source after the PostgreSQL delete.
- Forget: `DELETE /api/patients/[id]/history` deletes history in PostgreSQL and calls `forgetSpace`. If the Geniffy erase fails, the response returns `memoryErased: false` / `MEMORY_UNAVAILABLE` status text and the UI shows a warning instead of claiming success.
- Backfill: `npm run memory:sync` (with the app running) calls the development-only `POST /api/memory/sync`, which re-adds every PostgreSQL visit per patient under the same ids and labels. Re-running updates sources instead of duplicating them. `npm run seed` alone does not sync Geniffy, so run `memory:sync` after seed/reset and after a forget-restore.
- Untouched by design: `POST /api/patients/[id]/check` and `src/lib/alerts.ts` stay pure PostgreSQL/code — Geniffy briefings are notes and never decide an alert. Admin dashboard clinical edits do not sync to Geniffy.

## Provider switch and fallback

`MEMORY_PROVIDER=auto|geniffy|demo` (default `auto`):

- `auto`: use Geniffy when `GENIFFY_API_KEY` is set and healthy; on a missing/revoked key or unreachable API, fall back to the deterministic demo memory built from PostgreSQL. Summaries, alerts and the app keep working.
- `geniffy`: force Geniffy; failures surface as "Memory unavailable" (summary notes block, ask box, medicine/visit/forget statuses).
- `demo`: force the local demo memory (the off-switch).

A failed memory save never discards the PostgreSQL record. Learning is asynchronous (seconds to a minute), so a save returns "Memory updating"; `sources.wait()` is used only in tests/sync, never in a user request. Geniffy errors are logged with ids and `requestId` only — never memory or visit text.

## Visit text

One fact per line, built from `memory.facts` templates in `src/data/config.json` via `buildVisitFactLines()` in `src/lib/visit-facts.ts` (the same templates the visit form previews):

    On 2026-12-01 at Demo Hospital A: cough and fever : viral respiratory infection.
    On 2026-12-01 at Demo Hospital A: allergy to penicillin recorded.
    On 2026-12-01 at Demo Hospital A: prescribed amoxicillin 500mg (active).
    On 2026-12-01 at Demo Hospital A: CBC test completed (result: normal).

The source title is `Visit on <date> at <hospital>`, `saidAt` is the visit date, timezone `Asia/Kolkata`, labels `{ kind: "visit", hospital_id }`. `setPerson(patient.name)` runs before the first write in a space so clinical facts are attributed to the patient.

## Consent and isolation

Every memory call happens after the route's session and consent checks, so a hospital without consent gets `403 FORBIDDEN_CONSENT` with zero Geniffy requests. Each patient's data lives only in their own `patient_<id>` space; the unbound client is never used for patient data.
