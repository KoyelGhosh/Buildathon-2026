# Geniffy

Phase 5 connects [Geniffy](https://geniffy.com) as MyCureSync's memory layer. One server-side client per process, one space per patient: `patient_<id>` (`memory.spacePrefix` in `src/data/config.json`). `src/lib/memory.ts` is the only file that imports the `geniffy` SDK. `src/lib/memory/demo.ts` stays as the deterministic fallback built from PostgreSQL.

## At a glance

| Product surface | What Geniffy adds | Where it is wired |
|---|---|---|
| Patient summary `/patient/summary` | “From memory” dashboard: current state, next steps, last visit, earlier episodes, lessons, open intentions, known facts | `recallBriefing` → `SummaryPanel.tsx`, `POST /api/patient/summary` |
| “What do you remember?” question box (patient only) | Free-text and Bengali questions answered with source citations | `askPatientMemory` → `SummaryPanel.tsx`, `POST /api/patient/memory` |
| Patient profile card on `/patient` (and read-only doctor view `/patients/[id]`) | Lasting/current facts grouped into topics, with disagreement warnings | `getPatientProfile` → `MemoryProfileCard.tsx` |
| Patient “Download my memory” | JSON export of only the patient's own space | `exportPatientMemory` → `MemoryExportButton.tsx`, `GET /api/patient/memory/export` |
| Visit save, edit, medicine change, delete | Save or re-teach a visit source, remove one source, or erase the whole space | `rememberVisit`, `syncVisitMemory`, `forgetVisit`, `forgetPatientMemory` |
| Follow-up intentions done/dropped | Mark a follow-up intention done/dropped in memory | `setPatientIntention` → `POST /api/patient/memory/intention` |
| Seeded history / restore | Backfill visits into Geniffy under stable ids | `npm run memory:sync` → `POST /api/memory/sync` |

### Lifecycle

1. The signed-in patient submits a visit on `/patient`; the visit is inserted into PostgreSQL first, then `rememberVisit` adds one `patient_<id>` source with `externalId: "visit-<id>"` (there is no approval-request queue in v5).
2. Geniffy learns the source asynchronously (usually seconds to a minute). The UI shows “Memory updating”; it is ready when the source has been learned.
3. Summaries, questions, profile cards and export read from the same patient space. Questions return citations pointing back to the memories they used.
4. Editing a visit or medicine re-adds the same source with fresh fact text so Geniffy retracts facts that no longer hold. Deleting a visit deletes its source; “Forget me” forgets the whole space.
5. `MEMORY_PROVIDER=auto` falls back to the deterministic PostgreSQL demo memory when Geniffy is unavailable; forced `geniffy` surfaces “Memory unavailable” instead. Alerts and `POST /api/patient/check` never call Geniffy.
6. Doctors only read patients who granted them consent; the doctor patient view shows the Postgres record and the memory profile card after the consent check. Doctors have no summary/ask surface; the patient's own summary and ask box are patient-only.

### Key files

| File | Responsibility |
|---|---|
| `src/lib/memory.ts` | Only `geniffy` importer: client setup, spaces, save, briefing, ask, profile, export, delete, forget, intention update, provider switch |
| `src/lib/memory-sync.ts` | Re-adds a visit source after edits and provides the `syncAllMemory` backfill |
| `src/lib/memory/demo.ts` | Deterministic fallback built from PostgreSQL |
| `src/lib/visit-facts.ts` | Builds one fact per line from visit records using `memory.facts` templates |
| `src/components/summary/SummaryPanel.tsx` | Renders briefing parts and the question box with citations (patient portal only) |
| `src/components/patients/MemoryProfileCard.tsx` | Renders grouped lasting/current profile items and clashes |
| `src/components/patient/MemoryExportButton.tsx` | Patient-only download button |
| `src/app/api/patient/summary/route.ts` | Patient own-record summary endpoint |
| `src/app/api/patient/memory/route.ts` | Patient own-space question endpoint |
| `src/app/api/patient/memory/intention/route.ts` | Patient own-space follow-up intention status |
| `src/app/api/patient/memory/export/route.ts` | Patient own-space JSON export |
| `src/app/api/memory/sync/route.ts` | Dev-only backfill endpoint used by `npm run memory:sync` |

## Function map

| Function | Where | SDK call | Purpose |
|---|---|---|---|
| `spaceForPatient` / `rememberVisit` | `src/lib/memory.ts` | `client.space("patient_" + id)`, `setPerson(name)`, `memories.add({ text, title, externalId, saidAt, timezone, labels })` | Save one patient-entered visit as one source (`externalId: "visit-" + visitId`) |
| `recallBriefing` | `src/lib/memory.ts` | `briefingFull({ cue })` | "From memory" dashboard in the 30-second summary: current state/focus/goal/next steps, last visit, earlier `episodes`, `lessons`, open `intentions`, and up to 8 known facts |
| `askPatientMemory` | `src/lib/memory.ts` | `ask(question)` | "What do you remember?" answer plus the memories it rests on as citations |
| `setPatientIntention` | `src/lib/memory.ts` | `setIntention()` | Mark an open follow-up done/dropped from the patient's summary |
| `getPatientProfile` | `src/lib/memory.ts` | `profile(patientName)` | Memory profile card: lasting vs current traits and `clash` items; demo fallback derives from PostgreSQL |
| `exportPatientMemory` | `src/lib/memory.ts` | `export()` | Patient-own "Download my memory" JSON (`/api/patient/memory/export`); demo fallback exports PostgreSQL records |
| `syncVisitMemory` / `syncAllMemory` | `src/lib/memory-sync.ts` | `memories.add()` under the same `externalId` | Re-add a visit after correction/edit; backfill seeded history |
| `forgetVisit` | `src/lib/memory.ts` | `sources.delete({ externalId })` | Remove a deleted visit's source |
| `forgetPatientMemory` | `src/lib/memory.ts` | `forgetSpace("patient_" + id)` | "Forget me": erase the whole space |

## Where it runs

- Save: only from the patient's own visit submit (`POST /api/patient/visits`) after `createVisit` has inserted into PostgreSQL. The patient owns the record; there is no approval-request step.
- Correct: `PATCH /api/patient/medicines/[id]` and `DELETE /api/patient/medicines/[id]` re-add the parent visit under the same `visit-<id>` `externalId` with regenerated fact text. Geniffy updates that source and retracts facts that no longer hold.
- Edit/delete visit: `PATCH /api/patient/visits/[id]` re-adds the same source; `DELETE /api/patient/visits/[id]` deletes the source after the PostgreSQL delete.
- Forget: `DELETE /api/patient/history` deletes the patient's history in PostgreSQL and calls `forgetSpace`. If the Geniffy erase fails, the response returns `memoryErased: false` / `MEMORY_UNAVAILABLE` status text and the UI shows a warning instead of claiming success.
- Backfill: `npm run memory:sync` (with the app running) calls the development-only `POST /api/memory/sync`, which re-adds every PostgreSQL visit per patient under the same ids and labels. Re-running updates sources instead of duplicating them. `npm run seed` alone does not sync Geniffy, so run `memory:sync` after seed/reset and after a forget-restore.
- Untouched by design: `POST /api/patient/check` and `src/lib/alerts.ts` stay pure PostgreSQL/code — Geniffy briefings are notes and never decide an alert. Admin dashboard clinical edits do not sync to Geniffy.

## Provider switch and fallback

`MEMORY_PROVIDER=auto|geniffy|demo` (default `auto`):

- `auto`: use Geniffy when `GENIFFY_API_KEY` is set and healthy; on a missing/revoked key or unreachable API, fall back to the deterministic demo memory built from PostgreSQL. Summaries, alerts and the app keep working.
- `geniffy`: force Geniffy; failures surface as "Memory unavailable" (summary notes block, ask box, medicine/visit/forget statuses).
- `demo`: force the local demo memory (the off-switch).

A failed memory save never discards the PostgreSQL record. Learning is asynchronous (seconds to a minute), so a save returns "Memory updating"; `sources.wait()` is used only in tests/sync, never in a user request. Geniffy errors are logged with ids and `requestId` only — never memory or visit text. Profile and export follow the same fallback: `auto` serves the deterministic PostgreSQL profile/export labelled "Demo memory", while forced `geniffy` shows "Memory unavailable" (export returns `503 MEMORY_UNAVAILABLE`).

## Product extras (Phase 5.5)

- Summary depth: `recallBriefing` calls `briefingFull({ cue })` and `SummaryPanel` turns its structured parts into a dashboard: a "Where things stand" card (`now`: status, focus, goal, updated date), "Next steps" (from `now.next_steps`, falling back to open `intentions`), "Last visit" (the newest in `last`), "Earlier episodes" (`episodes` with the latest visit filtered out so it is not repeated), "Lessons" (`lessons`: statement, why/when it applies), and a collapsible "What is known" list (up to `memory.briefing.factLimit` = 8 memories with date and kind). Empty sections are hidden and the raw memory note is kept only as a fallback/details, not as the main body; parts render only when Geniffy is the provider (the PostgreSQL briefing already covers the demo path, with deterministic briefing lines shown as labeled tiles).
- Patient profile: `MemoryProfileCard` is rendered on the patient's own portal page (`/patient`, session row only) and read-only on the doctor patient page (`/patients/[id]`, inside the consent gate so it only runs after consent). It takes the `profile(patientName)` `lasting` and `current` items, strips the repeated patient-name prefix, and groups them into underlined topic boxes (Allergies, Conditions, Medicines, Tests & results, Visits, Other notes) with counts and "Since" dates; `clash: true` items still appear in a warning box. Demo fallback derives lasting traits (allergies, diagnoses, tests) and current items (latest visit, active medicines) from PostgreSQL and reports allergy-group clashes.
- Patient control: the patient portal has "Download my memory" (`MemoryExportButton`), which fetches `GET /api/patient/memory/export`. The route takes no patient id parameter — the space comes only from the signed-in patient session row — and returns a JSON attachment of `export()` (or the demo PostgreSQL export). Doctors cannot call it.
- Bengali dictation: `src/lib/client/dictation.ts` wraps the Web Speech API with a `lang` parameter. The visit form (reason/diagnosis) and the summary ask box each have an `EN` / `বাংলা` toggle setting `en-IN` or `bn-IN`; transcripts fill the field/input verbatim and no translation or transliteration runs, so Bengali words are saved as typed in visits and facts. `features.voiceDictation` still gates the button.
- Built-with config: `opencode.json` at the repo root adds the `opencode-geniffy` plugin (`"plugin": ["opencode-geniffy"]`). The per-machine sign-in (`opencode mcp auth geniffy`, then `geniffy login` in a chat) and the screenshot proof are manual Phase 6 items.

## Ask box extras (Phase 7)

- The ask box keeps a client-side thread of earlier completed Q/A exchanges for the current session (no server persistence); "Print summary" hides it along with the ask controls.
- `POST /api/patient/memory` is throttled in-process (15 questions/minute per patient, `429 RATE_LIMITED`).
- `ask()` results map `why` and `clash` into the answer payload; citations carry source title, kind and date.
- `askPatientMemory` also calls `searchFull(question)` in parallel (failure-isolated) and returns up to 5 matching episodes, lessons and open intentions as "Related memory".
- Suggested questions come from PostgreSQL records/intentions deterministically; when `OPENROUTER_API_KEY` is set, the optional OpenRouter helper in `src/lib/summary.ts` adds a question interpretation and up to 4 answer-specific follow-ups. Missing/failed OpenRouter calls fall back silently; Geniffy answers never depend on it.
- Briefing freshness shows `updatedAt` (newest `learned_at`) or "Still learning" when `unread` turns exist.

## Visit text

One fact per line, built from `memory.facts` templates in `src/data/config.json` via `buildVisitFactLines()` in `src/lib/visit-facts.ts` (the same templates the visit form previews):

    On 2026-12-01 at Northaven Multispeciality Hospital: fever and cough for four days : acute viral respiratory infection.
    On 2026-12-01 at Northaven Multispeciality Hospital: allergy to penicillin recorded.
    On 2026-12-01 at Northaven Multispeciality Hospital: prescribed azithromycin 500 mg once daily for 3 days (stopped).
    On 2026-12-01 at Northaven Multispeciality Hospital: CBC test completed (result: Haemoglobin 12.6 g/dL; WBC 9,200/µL; platelets 2.6 lakh/µL).

The source title is `Visit on <date> at <hospital>`, `saidAt` is the visit date, timezone `Asia/Kolkata`, labels `{ kind: "visit", hospital_name }`. `setPerson(patient.name)` runs before the first write in a space so clinical facts are attributed to the patient.

## Consent and isolation

Every memory call happens after the route's session and consent checks; a doctor without consent gets `403 FORBIDDEN_CONSENT` with zero Geniffy requests, and the patient memory routes always use the signed-in patient's own row and space. Each patient's data lives only in their own `patient_<id>` space; the unbound client is never used for patient data.
