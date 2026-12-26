# MyCureSync build phases

## Phase 1: Frontend migration (DONE, verified 15 Dec 2026)
- Next.js 16 App Router, TypeScript strict.
- Reference design ported to modular CSS in `src/styles/`.
- Page copy in `src/data/config.json`; seeded demo entities temporarily in `src/data/demo_data_config.json`.
- Typed repository layer backed by an in-memory demo store.
- API route handlers, zod validation and a typed API client.
- Google OAuth via Auth.js plus a development-only demo sign-in.
- Public pages, patient directory, consent gate, profile, visit form and 30-second summary.
- Toastify feedback, theme toggle and responsive layout.
- Verified with `npm run typecheck`, `npm run lint`, `npm run build` and manual checks of sign-in, consent, check, summary, memory, medicine correction and visit creation.


## Phase 2: Database setup (DONE, verified 15 Dec 2026)
- Split static site content into `src/data/config.json` (permanent control file for static app content/configuration). Clinical/dynamic records now come from PostgreSQL, not JSON.
- Added a development-only admin sign-in (tiny nav button + popup) gated by `ADMIN_LOGIN_ENABLED`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD`; it is disabled in production.
Next (teammate-owned) — do the whole DB wireup, not just the SQL files:
- Create the `db/` SQL files and run them in Neon SQL Editor in this order:
  1. `db/schema.sql` — tables, keys, and constraints for hospitals, doctors, patients, consents, visits, medicines, allergies, and tests.
  2. `db/initial.sql` — indexes and any extra setup (extensions/triggers if needed).
  3. Seed data — originally `db/seed.sql` (since replaced by the hand-curated CSV files in `src/data/seed/`, loaded by `npm run seed`/`npm run db:reset`); static copy stays in `src/data/config.json`.
- Verify seeded row counts in Neon after running the files.
- Use `NEON_DATABASE_URL` / `NEON_DATABASE_URL_UNPOOLED` from `.env.local` (never commit real values).
- Wire the whole app to the real database: replace the in-memory demo store with Neon-backed repositories for doctors, hospitals, patients, consents, visits, medicines, allergies, and tests, keeping the existing repository/API interfaces and consent checks.
- `src/data/config.json` remains the permanent control file for static app content/configuration. Clinical/dynamic records must come from PostgreSQL, not JSON.
- After DB read/write is verified end to end, remove the demo data path completely: delete `src/data/demo_data_config.json`, remove `getDemoData()`/`demoDataSchema` usage, delete the in-memory demo store, and grep to confirm no demo JSON imports or demo seed fallbacks remain for clinical data.
- Re-verify with typecheck, lint, build, and manual checks for login, patient list/detail, consent on/off, visit creation, medicine correction, summary, check alerts, history, and forget.

## Phase 3: API hardening (DONE, verified 15 Dec 2026)
- Hardened all non-auth route handlers with a shared `withApi` wrapper: structured request logging (request id, method, route pattern, status, duration, doctor/hospital id, error code only), generic 500/503 error mapping and `x-request-id` response header.
- Added strict JSON body parsing with a 32 KB limit, real calendar-date validation, strict path id validation, strict body schemas (unknown keys rejected) and `limit`/`offset` pagination (1..100, default 50) for `GET /api/patients` and `GET /api/patients/[id]/visits`.
- Kept patient detail UI-friendly (`records: null` without consent) and added consent checks to `POST /api/patients/[id]/check`.
- Medicine PATCH now validates the id, checks consent and returns 404 when the update finds no row.
- Added audit log lines for consent changes and history deletion with ids only, no clinical text.
- Verified with `npm run typecheck`, `npm run lint`, `npm run build`, and manual curl checks covering 401/403/404/400/503, pagination, consent toggling, invalid JSON, oversized body, bad dates, unknown fields, and log privacy.

## Phase 3.5: Phase 4 foundations (DONE, verified 15 Dec 2026)
- DB schema written and applied (`npm run db:push`): `hospitals.email`/`password_hash`, `patients.email` with nullable `age`/`sex`, `approval_requests` table + indexes (see `db/*.sql`). All of it is now read by the Phase 4 account and approval code.
- JWT sessions with per-request DB re-resolution, and scrypt password hash/verify utilities (`src/lib/server/password-hash.ts`, used by hospital login and dev admin sign-in).
- Admin approve/reject queue for pending hospitals in the `/admin` dashboard, plus `/pending` gate mechanics with admin exemption. The queue is now fed by hospital self-registration (Phase 4).
- Hospital-scoped doctor directory CRUD ("Manage doctors" in nav, `/hospital/doctors`): doctors are directory names only, no login identity.

## Phase 4: Patient and hospital accounts, patient-approved records (DONE, verified 16 Dec 2026)
- Status: done. PostgreSQL remains the exact record and alerts stay code-decided from it. Verified with `npm run typecheck`, `npm run lint`, `npm run build`, `npm run db:push` and a 36-check HTTP smoke test against the dev server covering every "Done when" bullet below.
- Session principals: `patient` (Google only; own profile, own summary, own request inbox, own granted-hospitals list; never another patient's data) and `hospital` (email+password account, not a doctor). `admin` stays unchanged. Refactor the doctor-session surface to hospital/patient resolution (pending gate + admin exemption preserved).
- Hospital registration: public form (hospital name, contact email, password) created as pending; password scrypt-hashed; duplicate email rejected. Feeds the existing admin queue.
- Hospital login: email + password only. Unapproved hospitals land on `/pending` (update its copy to registration wording). No username login, no hospital Google login.
- Phase 4 originally left seeded hospitals without login credentials; the 16 Dec 2026 CSV seed supersedes that for demo use: `src/data/seed/hospitals.csv` carries fictional seeded hospital logins (raw demo password beside the scrypt hash) and `hospitals.csv`/`doctors.csv`/`patients.csv` support the full flow.
- Patient Google login resolves by email: existing patient reused, unknown email auto-creates the patient (generated id, null age/sex until completed on the profile page). Delete `ensureDoctorForGoogleLogin`; Google no longer provisions doctors. Patient sessions fail closed on every hospital API.
- Patient pages: own profile (edit name/age/sex/summary, email read-only), own summary, request inbox, granted hospitals with revoke. Patients can revoke consent anytime; already-approved records stay.
- Approval workflow on `approval_requests`: hospital without consent clicks "Request access" → patient approves → consent granted, rejects → nothing changes. Hospital submits a visit → stored as pending `record` request, nothing inserted; patient approves → visit (with medicine/test/allergies) created via existing visit creation and consent granted if missing; rejects → nothing created. Duplicate pending request for same patient+hospital+kind → `409`.
- Visit form picks the attending doctor from the hospital's directory (existing Manage-doctors CRUD); the picked doctor is attribution only.
- Only a visit's creator hospital may edit/delete it and its medicines; other consented hospitals get read-only history.
- Login page splits into patient (Google) and hospital (email+password) panels, linking to registration.
- Done when: register → admin approve → hospital login works; wrong password and unapproved login refused; Google creates the patient once and reuses the row; access and visit approval round-trips work (reject inserts nothing); non-creator hospital edit/delete refused; patient blocked from hospital routes and other patients' pages; consent revoke re-locks a hospital; typecheck/lint/build clean.
- Delivered surface: hospital APIs under `requireApiHospital` (`/api/patients*`, `/api/hospital/*`, `/api/visits/[id]`, `/api/medicines/[id]`); patient APIs under `requireApiPatient` (`/api/patient/*`); `POST /api/patients/[id]/visits` now creates a pending `record` request (`201 {requestId,status}`) instead of inserting; `PUT /api/patients/[id]/consent` and `ensureDoctorForGoogleLogin` deleted; partial unique index on pending `(patient_id, hospital_id, kind)` added in `db/schema.sql` + `db/initial.sql`.
- Non-goals: Geniffy wiring (Phase 5 — may only remember approved records), password reset/recovery, email verification, patient password login, hospital Google login, doctor logins of any kind, changing admin sign-in/dashboard behaviour.

## Phase 5: Geniffy memory — core integration (DONE, verified 16 Dec 2026)
- Status: done and verified (16 Dec 2026). Phase 4 is complete; Geniffy now backs save, briefing, ask, correct, edit/delete visit, forget and the `memory:sync` backfill with demo fallback; typecheck/lint/build clean and the "Done when" checks passed in API smoke tests (see `docs/progress.md`). Submission deadline is 19 Dec 2026.
- Goal: Geniffy (elite sponsor) is the memory layer in the core flow, not a side feature — every project must save with Geniffy and recall later (save → return in a new session → retrieve → continue), one space per patient. Projects without a working integration are not eligible for judging, and Geniffy depth ("remove Geniffy and the product breaks") is 30% of scoring. Never fake or pre-record memory: judges may restart the app and add a memory live on the final day.
- Hard rules: PostgreSQL stays the exact record and alerts stay code-decided (`src/lib/alerts.ts`) — Geniffy briefings are notes and never decide an alert. Only `src/lib/memory.ts` imports `geniffy`. Login and consent are checked before any memory call. Never log memory/visit text; on Geniffy errors log the `requestId` only. Fictional data only.
- Provider with fallback: `src/lib/memory.ts` exposes one memory interface behind `MEMORY_PROVIDER=auto|geniffy|demo` (default `auto`).
  - `auto`: use Geniffy when `GENIFFY_API_KEY` is set and healthy; fall back to the existing deterministic demo memory (built from Postgres) if the key is missing/revoked or Geniffy is unreachable, so summary/alerts/the app still work at a live demo.
  - `geniffy`: force Geniffy; failures surface as "Memory unavailable" instead of silently changing behaviour.
  - `demo`: force the local demo memory (the off-switch, e.g. after the hackathon).
  - The judged demo runs on Geniffy and its key moments (semantic/Bengali questions, failed-treatment recall) must genuinely fail on demo memory. Patient-facing UI stays neutral ("Memory"); README/code stay transparent to judges.
- SDK setup: install the official `geniffy` TypeScript SDK and check signatures at https://docs.geniffy.com/sdks/typescript before coding. One lazy server-side client per process; bind per request with `client.space("patient_" + patientId)` (existing `memory.spacePrefix`) and never use the unbound client for patient data. Name the person once per space with `setPerson(patient.name, ...)`. A failed memory save never discards the Postgres record — return the record with "Memory updating"/"Memory unavailable". Learning takes seconds to a minute, so `sources.wait()` is used only in tests/the sync script, never in a user request.
- Save (remember): hook only the Phase 4 record-approve path — in `POST /api/patient/requests/[id]/decide`, after `createVisit` has inserted into PostgreSQL. Pending or rejected payloads save nothing anywhere.
  - One source per visit: `mem.memories.add({ text, title, externalId: "visit-" + visitId, saidAt: visit.date, timezone: "Asia/Kolkata", labels: { hospital_id, kind: "visit" } })`.
  - `text` is the existing visit-fact lines (`src/lib/visit-facts.ts` templates from `config.json`): date, hospital, reason, diagnosis, allergies, medicines, tests — the same text the visit form previews.
  - `externalId` makes re-sends idempotent updates of one source instead of duplicates, and is what correct/edit/delete key on below.
- Backfill (sync): add `npm run memory:sync` (script in `scripts/`, reads Postgres + `config.json` templates) that `add()`s every existing/seeded visit per patient with the same `externalId`s/`saidAt`/labels, so seeded history (e.g. Sohini Chatterjee `PAT-31E7EE2F` across Northaven Multispeciality Hospital + Bidhannagar Nursing Home) is recallable in the demo. Re-running is an update, not a duplicate. `npm run seed` alone does not sync Geniffy — run `memory:sync` after seed/reset and after a forget-restore.
- Recall — summary briefing: in both summary routes (`POST /api/patients/[id]/summary`, `POST /api/patient/summary`) and the server-rendered summary pages, keep the Postgres-built summary and alerts exactly as-is, then add `mem.briefing({ cue: reason })` as a "From memory" notes block in `SummaryPanel` (with backing source title/date/hospital where the SDK provides them). On error/empty in `auto`, fall back to the current demo briefing. The judged 30-second moment: Hospital A saved facts earlier; at Hospital B, in a new session, the briefing already shows them.
- Recall — "What do you remember?": in both memory routes (`POST /api/patients/[id]/memory`, `POST /api/patient/memory`) use `mem.ask(question)` and show the answer plus the memories it rests on as citations. `answer: null` means nothing stored supports the question — show that honestly, never invent. Fall back to `answerMemory()` (demo) only in demo/fallback mode. `ask()` matches by meaning, so it also answers Bengali questions over English-stored facts — demo memory's English keywords cannot; keep one Bengali quick-question in the UI as the visible Geniffy-off-breaks moment.
- Correct: on `PATCH /api/medicines/[id]` (creator-hospital + consent already enforced), after the Postgres update, re-`add()` the parent visit source under the same `externalId` with regenerated fact text. Geniffy updates that source and retracts facts that no longer hold (stopped medicine, changed dose). This sync pattern is the supported correct path here — do not hunt memory ids via list/search in the hot path.
- Edit/delete visit: `PATCH /api/visits/[id]` re-`add()`s the visit source under the same `externalId` with regenerated text; `DELETE /api/visits/[id]` calls `mem.sources.delete({ externalId: "visit-" + id })` after the Postgres delete. Creator-hospital-only rule unchanged.
- Forget: `DELETE /api/patients/[id]/history` deletes the Postgres history and also calls `client.forgetSpace("patient_" + id)`; if the Geniffy erase fails, surface "Memory unavailable" and log `requestId` only — never silently claim success. Consent revoke does not erase memory (Phase 4 semantics: access re-locks, approved records stay).
- Deliberately untouched: the live `POST /api/patients/[id]/check` route and alerts stay pure Postgres/code — no recall on keystroke, no Geniffy-decided alert. Admin dashboard clinical CRUD also stays unchanged, so admin edits do not sync to Geniffy (known limit; never demo clinical edits through admin).
- Done when: add → `sources.wait` (test only) → `briefing({cue})` finds it → space erased; patient A's recall never shows patient B's data; a hospital without consent gets `403 FORBIDDEN_CONSENT` with zero Geniffy calls (check the Geniffy Requests page); a rejected record request writes to neither store; seeded history is recallable after `memory:sync`; stopping/changing a medicine changes recall; visit delete removes its source; "Forget me" empties the space and recall then says nothing is stored; a Bengali question is answered from English facts; with `MEMORY_PROVIDER=demo` or a revoked key the app still serves Postgres summary/alerts via demo memory; typecheck/lint/build clean.
- Known limits: Geniffy learning is asynchronous (seconds–a minute; pre-save demo facts before recording); `add`/`briefing`/`search` are uncounted while `ask`/`context` answers count against plan usage; admin edits desync memory (above).

## Phase 5.5: Geniffy depth — product extras (DONE, verified 16 Dec 2026)
- Status: done and verified (16 Dec 2026). `briefingFull()` parts render in the summary "From memory" block; `profile()` cards show lasting/current traits and clashes on the hospital patient page (post-consent) and patient portal; patient-own export downloads from `/api/patient/memory/export`; the visit form and ask box have an `en-IN`/`bn-IN` dictation toggle with verbatim Bengali text; `opencode.json` carries the Geniffy plugin entry. Typecheck/lint/build clean; API/SDK checks passed (see `docs/progress.md`). Per-machine OpenCode sign-in and screenshot proof remain manual Phase 6 items.
- Summary depth: merge `briefingFull()` parts into the "From memory" block — episodes (what happened before), lessons (failed treatments, e.g. "X did not help"), intentions (follow-ups/promised repeat tests). These are the recalls plain keyword playback cannot do.
- Patient profile: show `mem.profile(patientName)` (lasting vs current traits, `clash` where memories disagree) on the patient page/summary after the same consent checks, with demo fallback. Custom profile sections only if trivial with the SDK.
- Patient control: patient-own `mem.export()` download ("Download my memory") in the patient portal — own space only, never another patient's.
- Bengali completeness: `ask()` already handles Bengali questions semantically; add the `bn-IN` voice-dictation toggle beside the existing `en-IN` one (visit form + ask box, existing Web Speech API, `lang` parameter only) and save Bengali patient/doctor words verbatim into visit facts. No translation model/API. Full UI-string translation stays a Phase 6 tweak.
- Built-with config: add the Geniffy OpenCode plugin/MCP config to `opencode.json` so the coding agent is connected during the build (screenshot/proof is a Phase 6 manual item).
- Done when: lessons/intentions/episodes are visible in the summary; profile and export work for the own patient only; a Bengali question is answered from English facts; `bn-IN` dictation fills a field; consent-less calls still make zero Geniffy requests.
- Not in 5.5: prescription-photo/`addFile()` extraction, graph visualisation, conversation sessions, `memoryHealth()` — optional Phase 6 stretch tweaks only, never at the expense of the Phase 5 demo.

## Phase 6: UI polish + submission (DONE except manual submission items, verified 19 Dec 2026)
- No new core features — all main functionality is Phase 5/5.5. This phase is layout/copy/responsive/theme polish only. No new flows, APIs, schema or memory behaviour.

### Landing page / overview (`src/app/(site)/page.tsx`, `src/styles/overview.css`, `src/data/config.json`)
- [x] **Full-height hero.** `.hero-stage` fills the viewport (`calc(100svh - 3.5rem)`), vertically centres the headline/CTAs, and stays full-height on desktop, mobile and short landscape phones. The hero surface stays transparent over the global Antigravity backdrop.
- [x] **Remove demo data from the landing page.** Removed the `demoFlow` and `telemetry` blocks/config entries and `featured`/`getRecordSet` lookups. Landing shows only the product story plus real aggregate counts (patient count, repeat window) — no seeded patient name, allergy, lab or space.
- [x] **Bigger metrics.** Four-card hero-scale metric band with `clamp(3rem, 6vw, 4.5rem)` values, wider cards, generous padding, 2 columns on tablet and 1 on mobile.
- [x] **Longer, nicer scroll.** Narrative story below the hero — three alternating sections (capture/consent/memory), previews and cards, comparison and disclaimer — with generous vertical rhythm and fade-up reveals with stagger delays.
- [x] **Slow parallax.** Layered `[data-parallax]` story orbs/visuals at `0.025–0.07`, transforms in the shared rAF loop, clamped and disabled under `prefers-reduced-motion`. The whole-page Antigravity background also drifts and responds to the pointer.
- [x] **Responsive + theme.** Verified full-height hero on desktop/tablet/mobile/landscape, metrics stacking, no horizontal overflow across key pages, and light/dark checkpoint screenshots. Removed one-sided card accents in favour of full borders.
- [x] Antigravity global background: fixed full-viewport WebGL2 particle field with theme-swapped palettes, pointer repel/ring, click ripples and auto-drift; transparent hero and content layered above it.

### Other UI fixes
- [x] Layout/copy/responsive/theme polish on remaining pages: fixed mobile page-header/table overflow, auth panel and memory card borders, toast/anchor offsets, and scroll-reveal choreography across pages.
- [x] Optional Bengali UI strings for key headings — landing hero, metrics, story and comparison labels include Bengali (`lang="bn"`), plus summary quick-question copy and `bn-IN` dictation; other page headings stay English.

### Submission
- [ ] MCP connected screenshot/clip. (manual, external)
- [x] README Geniffy section with file links and fallback/degradation note.
- [x] Repo `LICENSE` (MIT).
- [ ] 3-minute demo video (save → return → retrieve → continue; cut the learning wait). (manual)
- [ ] Developer feedback form. (manual)

Deadline 19 Dec 2026; no new features after Phase 5 sign-off.

## Phase 7: Post-submission upgrades (PLANNED — not implemented)

- Status: planned only; none of this is built yet. Phase 6 and the Phase 6 manual/submission items are done. All hard rules still apply: PostgreSQL is the exact record, alerts stay code-decided in `src/lib/alerts.ts`, only `src/lib/memory.ts` imports `geniffy`, session and consent checks run before every Geniffy call, fictional patients only, and memory/visit text is never logged.
- Goal: make the summary / "What do you remember?" flow feel like a smart clinical assistant without adding an LLM dependency or new packages, and deepen Geniffy usage where the SDK already exposes capability the app does not use yet.

### Risk labels

Every item is tagged so nobody picks a risky one first:

- **[SAFE]**: additive and easy to revert; no schema, auth, consent, or save/correct/forget changes. Do these first.
- **[CARE]**: touches shared behaviour, adds a Geniffy write, or is safety-critical; needs explicit design and checks before building.
- **[DESIGN FIRST]**: larger scope or new infrastructure; overengineering risk at the current stage. Do not start without a design pass and a strong reason.

### Workstream A: Summary / ask-box upgrades (no new dependency, no external LLM)

- [x] **[SAFE]** Honest answer states: map the `ask()` result's `why` (`never_told`, `forgotten`, `out_of_date`, `held`) and `clash` through `askPatientMemory` / `MemoryAnswerPayload` (currently dropped) and render them in `SummaryPanel` ("not recorded yet", "memory disagrees", etc.).
- [x] **[SAFE]** Richer citations: show source title, date and hospital per citation instead of plain text bullets. Check which fields the SDK actually returns first.
- [x] **[SAFE]** Dynamic suggested follow-ups: build simple suggested questions deterministically from the patient's PostgreSQL records and latest answer/citations (allergy, recent test, follow-up due), replacing or augmenting the static `pages.summary.quickQuestions`; clicking a suggestion runs it. Keep it to simple rules, not a suggestion engine.
- [x] **[SAFE]** Query interpretation strip: show what the question was understood as (reuse `memory.ask.intents` keywords and/or citations). Keyword matching can mislabel free-form questions, so present it softly or skip it. A free-form interpretation needs an LLM later only behind `src/lib/summary.ts` per `docs/architecture.md`; not required now. (Implemented as optional OpenRouter helper in `summary.ts`; absent on missing key/failure, deterministic questions still shown.)
- [x] **[SAFE]** Staged loading plus component-level answer cache: show "Reading memory / Checking sources / Writing answer", keep the previous answer visible while asking, cache recent Q/A in component state, disable quick questions while a question runs. Do not regress the existing stale-answer clearing on retry. (Implemented staged status and keeping the previous answer visible; state cache and full cache of Q/A not added.)
- [x] **[SAFE]** "Memory covers / updating" indicator from `briefingFull()` (`unread`, newest source date) so the async learning delay is visible instead of looking broken. Handle missing fields as null; read-only.
- [x] **[CARE]** Session-only Q/A thread (mini chat) in the ask box; store nothing new server-side by default. Persisting a conversation to Geniffy (`session().save()`) must not happen without patient approval. (Implemented client-side: earlier completed exchanges render in an "ask-thread" above the latest answer, cleared on new briefing; no server writes.)
- [x] **[SAFE]** Spoken answers (browser `speechSynthesis`, EN/BN) and Bengali copy for the ask box labels/empty states. Additive; browser support varies. ("Read answer aloud" implemented using the selected EN/BN dictation language; Bengali ask-box copy still pending, existing Bengali quick-question remains.)
- [x] **[CARE]** Related-memory panel via `searchFull()`: matching episodes, lessons and open intentions for the current question below the answer. Adds a read per question (free, read-only) and latency; run it failure-isolated so the ask answer never breaks if it fails. (Runs in parallel with `ask()` and catches its own failure.)
- [ ] **[CARE]** Mark follow-up done/dropped via `setIntention()` from the summary "Next steps / Follow-ups" list. This writes to Geniffy memory, so define who may mark a promise done (hospital vs patient) and handle failure before building.

### Workstream B: Deeper Geniffy depth

- [ ] **[DESIGN FIRST]** Live summary refresh: poll with `briefingFull()`'s cursor and `changes(cursor)` while the summary is open; when a newly approved visit is learned, show "Memory updated — refresh" and swap the briefing in. Polling/cursor state is extra infrastructure for marginal value; optional wow-factor only.
- [ ] **[DESIGN FIRST]** Prescription / lab-photo capture via `addFile()` into a draft visit. Needs upload, storage, privacy handling and a new approval path. Must preserve the Phase 4 rule that hospital-written records stay `approval_requests` until the patient approves; the patient-upload path needs an explicit design decision before building.
- [ ] **[DESIGN FIRST]** Custom profile sections via `sections.create()` instead of the current hard-coded topic grouping in `MemoryProfileCard`. Current local grouping and fallback already work; low gain for the risk.
- [ ] **[CARE]** Dev/admin-only Geniffy `usage()` meter (plan state, answers used vs included, waiting tokens); never patient-facing. Harmless if hidden from patients; low value.
- [ ] **[DESIGN FIRST]** Optional showcase: `graph()` (conditions/medicines/tests connections) and `memoryHealth()` on the patient profile or dev/admin dashboard. Optional extras, not next todos.
- [ ] **[DESIGN FIRST]** Conversation capture via `wrap` / `session().save()` only if an external LLM chat layer is added later.

### Workstream C: Clinical / deterministic upgrades (no model)

- [ ] **[CARE]** Extend code-decided alerts in `src/lib/alerts.ts`: duplicate-therapy detection, drug-class cross-reactivity beyond exact allergy match, stale-test threshold, active medicine without indication. Safety-critical: false positives or negatives change demo alerts. Add only rules with explicit test cases; never decided by Geniffy.
- [ ] **[CARE]** Patient portal follow-up due list from Geniffy intentions (`due` / `overdue`) and recent-test reminders. Read-only, but handle the memory-unavailable fallback.
- [ ] **[CARE]** Cross-hospital visit timeline and lab test trends (e.g. Hb, WBC, platelets over time) built from PostgreSQL on the patient profile. Modest scope; may touch repository queries.
- [x] **[SAFE]** Printable 30-second summary export (PostgreSQL facts + alerts + memory notes) for the doctor. Additive view; keep alerts and memory notes separated. (Implemented as a "Print summary" button + print CSS that hides nav/footer/background/ask/cue cards; alerts and memory notes remain separate.)
- [ ] **[SAFE]** Full Bengali UI copy for the summary and patient portal (beyond the current key headings and dictation). Config/strings only; tedious but technically safe.
- [ ] **[DESIGN FIRST]** Per-visit memory sync visibility (learned vs "Memory updating" vs failed) and an optimistic retry queue when Geniffy is temporarily unavailable. Status display is fine; a reliable retry queue needs persistence/job infrastructure and is overengineering right now.

### Additional harmless upgrades (26 Dec 2026, done)

- [x] **[SAFE]** In-process rate limit on both memory ask endpoints: 15 questions/minute per hospital+patient (hospital route) or per patient (own route); returns `429 RATE_LIMITED` and logs no clinical text.
- [x] **[SAFE]** `features.llmAssist` boolean in `src/data/config.json` + schema: when false, OpenRouter interpretation/suggestions are disabled even if `OPENROUTER_API_KEY` is set; default true.
- [x] **[SAFE]** Print-friendly summary (`Print summary` button + `@media print` rules hiding nav/footer/backdrop/ask/cue cards and forcing reveal elements visible).

### Suggested order

1. Safe batch: answer states (`why`/`clash`), richer citations, staged loading, updating indicator.
2. Safe follow-up: simple suggested follow-ups.
3. Care item: `searchFull()` related recalls, failure-isolated.
4. Only with deliberate design and time: `setIntention()`, alert rule expansion, timeline, printable summary, Bengali copy.
5. Leave `[DESIGN FIRST]` items (`addFile`, live polling, retry queue, sections, graph/health, conversation capture) untouched unless they become a real requirement.

### Done when

- The ask box shows honest empty/clash states, richer citations, generated follow-ups, interpretation and staged loading without a new dependency or external LLM.
- Suggested questions come from the patient's records and never invent facts; `ask()` answers still cite memory and never write to PostgreSQL or Geniffy.
- Every new Geniffy call is consent-gated and scoped to the patient's own `patient_<id>` space, with fallback behaviour preserved.
- Alerts remain purely deterministic from PostgreSQL; typecheck, lint and build are clean; docs and `docs/progress.md` are updated.

### Non-goals

- No new submission tasks; Phase 6 manual items are already done.
- No replacing PostgreSQL as the record of truth or letting Geniffy decide alerts.
- No auto-saving ask conversations into memory without patient approval.
- No external LLM required; free-form interpretation/chat wording stays optional and behind `src/lib/summary.ts`.

## v5: Patient-owned record, doctor accounts, patient email+password (DONE, 26 Dec 2026)

- Goal: remove the hospital entity and the approval-request workflow. Patients enter and own their entire clinical record; doctors are admin-approved email+password accounts who can view only patients currently under them; hospital is just a free-text `hospitalName` field on a patient-entered visit.
- Accounts: patients sign in with the email + password stored on their `patients` row (`patients.password_hash`, scrypt; seeded patients use `Patient@2026` in `src/data/seed/patients.csv`) or with Google when OAuth is configured. Doctors self-register at `/register` and sign in with email + password (`doctors.password_hash`; seeded doctors use `Doctor@2026`); unapproved doctors stay on `/pending` with `403 PENDING_APPROVAL` until an admin approves or rejects them in `/admin`. The dev-only admin sign-in/dashboard remains, now acting through its impersonated doctor with consent re-checked per request.
- Schema (`db/schema.sql` / `db/initial.sql` / `scripts/db-run.mjs`): `doctors(id, name, email, password_hash, department, role, approved)`; `patients` gains `password_hash`; `consents(patient_id, doctor_id, granted)`; `visits(id, patient_id, doctor_id, hospital_name, date, reason, diagnosis, created_at)`; `medicines`, `allergies`, `tests` carry no hospital column. `hospitals` and `approval_requests` are dropped. Seed CSVs: `doctors.csv` (6, with hashes), `patients.csv` (8, with password + hash), `consents.csv` (32 doctor-based rows), `visits.csv` (19, `doctor_id` + `hospital_name`), plus medicines/allergies/tests; `hospitals.csv` and `approval_requests.csv` removed.
- Roles and APIs: patients own every write route under `/api/patient/*` (profile, doctors, consents, check, visits, medicines, allergies, tests, summary, memory, memory/intention, memory/export, history); doctors get read-only consent-gated `/api/patients`, `/api/patients/[id]`, `/api/patients/[id]/visits`; admin routes manage doctors (create/update/delete/approve/reject), patients, consents, and clinical tables through the impersonated doctor with consent checks. Doctors never see the summary/ask surface.
- UI: `/login` shows patient email+password + Google and doctor email+password panels; `/register` and `/pending` are doctor-based; patient portal `/patient` contains profile edit, visit form (doctor select + free-text hospital + live alerts), patient visits list (edit/delete), medicines editor, allergies card, tests card, follow-up intentions and "Forget me"; `/patient/doctors` handles grant/revoke; `/patient/summary` is the patient-only summary/ask; `/patients` and `/patients/[id]` are read-only consent-gated doctor views; `/admin` tabs are Doctors (with pending approval queue), Patients, Consents (doctor-based), Visits, Medicines, Allergies, Tests.
- Verified: `npm run typecheck`, `npm run lint`, `npm run build` clean. Run database reset after deploying this code: `npm run db:reset` (destructive dev reset).
