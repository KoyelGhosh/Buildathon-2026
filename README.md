<p align="center">
  <img src="https://www.buildathon.studio1hq.com/brand-kit/readme-banner.jpg" alt="Buildathon 2026 by Studio1" width="100%" />
</p>

<p align="center">
  <img src="public/logo/mycuresync-mark.svg" alt="MyCureSync logo" width="64" height="64" />
</p>

<h1 align="center">MyCureSync</h1>

<p align="center">A patient-owned, consent-first health record that travels across hospitals, built for patients and OPD clinicians in Kolkata.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Buildathon-2026-2f8cff?style=flat-square" alt="Buildathon 2026" />
  <img src="https://img.shields.io/badge/Problem%20statement-PS--01-f26a1b?style=flat-square" alt="Problem statement" />
  <img src="https://img.shields.io/badge/Memory-Geniffy-17b26a?style=flat-square" alt="Built with Geniffy" />
</p>

<p align="center">
  <a href="#demo">Demo</a> ·
  <a href="#the-problem">Problem</a> ·
  <a href="#how-geniffy-is-used">Geniffy</a> ·
  <a href="#run-it-locally">Run it</a> ·
  <a href="#team">Team</a>
</p>

> Prototype for demonstration only. It uses fictional synthetic data and is not a medical device or a substitute for clinical judgement.

---

## Demo

| | |
| --- | --- |
| Video (3 minutes) | [Click Here](https://www.youtube.com/watch?v=0UvIn9dlIX0) |
| Live app | [mycuresync.vercel.app](https://mycuresync.vercel.app/) |
| Slides (PDF) | [Click Here](https://drive.google.com/file/d/1Cwkz2V8ls36QLaoYatKpZAylGF4eLifm/view) |
| Problem statement | PS-01 · Continuity of Care Across Hospitals ([all statements](https://www.buildathon.studio1hq.com/problem-statements)) |

### Demo accounts

Seeded hospital logins are fictional. Patient accounts use Google sign-in; seeded patient emails are reserved `@example.com` addresses, so on the live app create a new patient account with Google and approve hospital access requests from `/patient/requests`. Locally you can also update Sohini's email in `/admin` to your Google email.

| Hospital | Email | Password |
| --- | --- | --- |
| Northaven Multispeciality Hospital | `reception@northaven.example.com` | `Northaven@2026` |
| Bidhannagar Nursing Home | `frontdesk@bidhannagar.example.com` | `Bidhannagar@2026` |
| Dakshin Kolkata Medical Centre | `helpdesk@dakshin.example.com` | `Dakshin@2026` |

1. Sign in as Northaven and request access to **Sohini Chatterjee** (`PAT-31E7EE2F`).
2. Approve the request as the patient, then open the seeded history and the 30-second summary as the hospital.
3. Start a visit, prescribe amoxicillin and order a CBC: the allergy and repeat-test alerts fire before submitting.
4. The submitted visit is only a pending request. Approve it as the patient in `/patient/requests`, then open the summary as the hospital.
5. Stop a medicine or edit a visit, then ask "What do you remember?" to see memory update with citations.
6. Use "Forget me" to remove the history from PostgreSQL and erase the patient's Geniffy space.

Step-by-step walkthrough: [docs/demo.md](docs/demo.md) · Timed script: [docs/demo-video.md](docs/demo-video.md).

## The problem

Patients in Kolkata move between hospitals with paper files. Records get lost, tests are repeated, and allergies or failed treatments are missed in short consultations. The result is slower care, avoidable cost and safety risk that follows the patient from one hospital to the next.

## What we built

MyCureSync keeps the clinical record in one place, lets the patient control who can see it, and turns the history into a summary the next doctor can read in under 30 seconds.

| Without MyCureSync | With MyCureSync |
| --- | --- |
| History lives in loose paper files | History follows the patient |
| Allergies depend on memory | Clashing prescriptions are flagged |
| Tests get repeated | Recent tests are highlighted |

- **Patient account (Google):** approve or revoke hospital access, approve every visit before it is saved, read a 30-second summary, download their own memory, and use "Forget me" to erase it.
- **Hospital account (email + password):** register for admin approval, request patient access, record visits with live allergy and repeat-test alerts, and edit or delete only the visits it created.
- **Shared record:** one history across hospitals, consent-gated reads and writes, Bengali labels and `EN` / `বাংলা` voice dictation, and a doctor directory that is names only.

## How Geniffy is used

Geniffy is the memory layer, not the record of truth. All SDK code lives in [`src/lib/memory.ts`](src/lib/memory.ts), the only file that imports `geniffy`; visit re-sync helpers live in [`src/lib/memory-sync.ts`](src/lib/memory-sync.ts), and the deterministic fallback lives in [`src/lib/memory/demo.ts`](src/lib/memory/demo.ts).

| Step | What happens | Code |
| --- | --- | --- |
| Save | When a patient approves a visit, `rememberVisit` stores one source (`visit-<id>`) in that patient's `patient_<id>` space. A failed memory save never discards the PostgreSQL record. | [src/lib/memory.ts](src/lib/memory.ts) |
| Return | A later session or another consented hospital opens the summary, the "From memory" notes, the memory profile card, or the patient's memory export. | [src/lib/summary.ts](src/lib/summary.ts) |
| Retrieve | `briefingFull()` builds the 30-second briefing parts, `ask()` answers questions with citations, `profile()` returns lasting and current facts, and `export()` returns the patient's own space as JSON. | [src/lib/memory.ts](src/lib/memory.ts) |
| Continue | The doctor gets a cross-hospital briefing, can ask "What do you remember?", corrections re-add the same source so stale facts are retracted, and "Forget me" erases the space. | [src/lib/memory.ts](src/lib/memory.ts) |

- **Spaces:** one isolated Geniffy space per patient (`patient_<id>`); no shared space.
- **Data:** fictional seeded patients only, each patient's memory kept separate, and "Forget me" removes the record from PostgreSQL and erases the patient's Geniffy space. `MEMORY_PROVIDER=auto` falls back to deterministic PostgreSQL demo memory when Geniffy is unavailable.
- **Alerts:** never decided by Geniffy. Allergy and repeat-test alerts are computed in code from PostgreSQL ([`src/lib/alerts.ts`](src/lib/alerts.ts)).

Full lifecycle, data format and limits: [`docs/geniffy.md`](docs/geniffy.md).

## Impact

- **30 seconds** for the next doctor to read a cross-hospital briefing instead of reconstructing a paper file.
- **19 seeded visits across 3 hospitals** (8 fictional patients) are recallable in one patient-owned record.
- **100% of clinical reads and writes** are gated by session and patient consent.
- **One memory space per patient**, so one patient's history never leaks into another patient's briefing or export.
- **0 alerts decided by a model**: allergy and repeat-test checks are deterministic code over PostgreSQL.

## How it works

![Architecture](docs/architecture.png)

The browser talks to Next.js App Router pages and route handlers. Auth.js establishes the patient or hospital session, and every clinical request is re-checked for identity and consent before it reaches the repository layer. Neon PostgreSQL stores the exact record: patients, consent, visits, medicines, allergies and tests. Alerts are computed in code from PostgreSQL. After a patient approves a visit, the approved facts are saved to that patient's Geniffy space, which returns briefings, cited answers and profiles. There is no separate LLM in the alert path.

## Project structure

```text
.
├── README.md            # this file
├── .env.example         # every key the app needs, no values
├── .gitignore           # ignores .env and .env.local
├── db/                  # schema.sql and initial.sql indexes
├── docs/                # architecture.png, architecture.md, api.md, geniffy.md, fields.md, demo.md, demo-video.md, progress.md
├── public/              # logo, favicons, manifest and social image
├── scripts/             # db-run.mjs (push, seed, verify, reset) and memory-sync.mjs
└── src/
    ├── app/             # pages, layouts and API route handlers
    ├── components/      # shell, auth, forms, summaries and UI
    ├── data/            # config.json and fictional CSV seed data
    ├── lib/             # memory, repositories, alerts, auth and validation
    ├── styles/          # plain CSS
    └── types/           # shared TypeScript types
```

`src/lib/memory.ts` is the only file that imports `geniffy`.

## Run it locally

**Requirements:** Node.js 20.9+ and npm, plus a Neon PostgreSQL database.

```bash
git clone https://github.com/KoyelGhosh/Buildathon-2026.git
cd Buildathon-2026
cp .env.example .env.local   # add GENIFFY_API_KEY and the other keys
npm install
npm run db:push              # create tables, indexes and load the fictional seed
npm run dev                  # http://localhost:3000
```

With the app running, backfill seeded visits into Geniffy (optional; `MEMORY_PROVIDER=auto` falls back to demo memory):

```bash
npm run memory:sync
```

Set these in `.env.local` (see [`.env.example`](.env.example)):

| Variable | Purpose |
| --- | --- |
| `AUTH_URL` | Public app URL (`http://localhost:3000` locally) |
| `AUTH_SECRET` | Auth.js session signing |
| `AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET`, `AUTH_GOOGLE_REDIRECT_URI` | Patient Google sign-in |
| `NEON_DATABASE_URL`, `NEON_DATABASE_URL_UNPOOLED` | App database (pooled) and setup scripts (direct) |
| `GENIFFY_API_KEY` | Geniffy memory; read only in `src/lib/memory.ts` |
| `MEMORY_PROVIDER` | `auto` (default), `geniffy` or `demo` |
| `OPENROUTER_API_KEY` | Optional: question interpretation and answer-specific follow-up suggestions; missing/failed calls silently fall back to deterministic suggestions (`features.llmAssist` in `src/data/config.json` disables it even with a key) |
| `OPENROUTER_MODEL` | Optional: OpenRouter model override (default `openrouter/auto`) |
| `ADMIN_LOGIN_ENABLED`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Development-only admin sign-in; never enable in production |
| `PRODUCTION` | `true` in production to hide developer-only explanatory copy |

For Google OAuth, add `http://localhost:3000/api/auth/callback/google` as an authorised redirect URI. Never commit `.env.local`; keep `GENIFFY_API_KEY` in server code only.

### Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run db:push` | Create schema and indexes, then load the fictional seed |
| `npm run seed` | Validate and upsert `src/data/seed/*.csv` only |
| `npm run db:verify` | Print table row counts |
| `npm run db:reset` | **Dev only, destructive:** drop and rebuild all tables, then seed |
| `npm run memory:sync` | Backfill PostgreSQL visits into Geniffy spaces (app must be running) |

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, plain CSS, inline SVG icons |
| Backend | Next.js route handlers and server components, Auth.js v5, Zod |
| AI model | Geniffy memory layer (model calls stay inside Geniffy; alerts are deterministic code) |
| Memory | Geniffy (`geniffy` npm package, one space per patient) |
| Database | Neon PostgreSQL (`@neondatabase/serverless`) |
| Hosting | Vercel ([mycuresync.vercel.app](https://mycuresync.vercel.app/)) |

## Safety and privacy

- Every patient, doctor and hospital in the seed is fictional.
- Patient and hospital identities come from the session and are re-checked on every request.
- Consent is checked before any clinical read or write; missing consent returns `403 FORBIDDEN_CONSENT`.
- Hospital-submitted visits stay pending requests until the patient approves them.
- Only the hospital that created a visit can edit or delete it.
- No clinical text is logged. Geniffy errors log ids and `requestId` only.
- Google OAuth sends sign-in identity to Google. Geniffy processes approved visit text on its servers. If `OPENROUTER_API_KEY` is set, a "What do you remember?" question plus a compact record context (allergies, active medicines, recent tests, last-visit reason/diagnosis, no patient name) is sent to OpenRouter for interpretation and suggested follow-ups; the answer itself still comes from Geniffy and nothing from OpenRouter is saved. Voice dictation uses the browser speech service, which may send audio to its provider; "Read answer aloud" uses browser speech synthesis locally.
- Alerts support the doctor's decision; they do not replace it. The absence of an alert does not mean a prescription is safe.

## More docs

| Document | Read it for |
| --- | --- |
| [docs/architecture.md](docs/architecture.md) | Request flow, folders and design decisions |
| [docs/api.md](docs/api.md) | API routes, validation and error codes |
| [docs/geniffy.md](docs/geniffy.md) | Geniffy lifecycle, data format and limits |
| [docs/fields.md](docs/fields.md) | Field definitions and validation |
| [docs/demo.md](docs/demo.md) | Seeded demo walkthrough and accounts |
| [docs/demo-video.md](docs/demo-video.md) | Timed 3-minute demo script |

## Team

Team name: **Qubits**

| Name | Role | GitHub |
| --- | --- | --- |
| Koyel Ghosh | Developer | [@KoyelGhosh](https://github.com/KoyelGhosh) |
| Sayantan Bharati | Developer | [@Sayantan-B-dev](https://github.com/Sayantan-B-dev) |

## Submission checklist

- [x] The demo shows save, return, retrieve and continue
- [x] Geniffy is used in the core flow, with links to the files above
- [x] The 3-minute video and the slides (PDF) are linked
- [x] `.env.example` is included and no keys are committed
- [x] The developer feedback form is submitted

---

<p align="center">Built by Qubits (Koyel Ghosh and Sayantan Bharati) at <a href="https://www.buildathon.studio1hq.com">Buildathon 2026</a> by Studio1 · Memory by <a href="https://geniffy.com">Geniffy</a></p>
