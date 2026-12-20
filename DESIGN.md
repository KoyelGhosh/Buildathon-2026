# MyCureSync Design Document

**Product:** MyCureSync — portable clinical memory across hospitals  
**Context:** Studio1 Buildathon 2026, PS-01: Continuity of Care Across Hospitals  
**Phase:** Phase 6 UI polish, verified 19 Dec 2026  
**Status:** Synthetic demo only. Not a medical device and not a substitute for clinical judgement.

This document describes the product design, visual system, interaction model, screen anatomy, component behaviour, accessibility rules, content strategy and implementation mapping for the current app. It is the design reference for anyone extending MyCureSync without breaking its clinical and safety assumptions.

Related documents:

- [`README.md`](README.md) — product overview and setup
- [`PHASES.md`](PHASES.md) — build phases and current status
- [`docs/architecture.md`](docs/architecture.md) — technical architecture
- [`docs/api.md`](docs/api.md) — API contract
- [`docs/fields.md`](docs/fields.md) — visit and patient fields
- [`docs/demo.md`](docs/demo.md) — demo script

---

## 1. Design intent

### 1.1 Product promise

A patient record that travels with the patient, so every doctor starts with the full history.

The interface must make three things feel immediate:

1. **The history is already here.** The next hospital does not start from zero.
2. **The safety checks are visible before action.** Allergy and repeat-test conflicts appear while the doctor is still drafting.
3. **The patient controls access.** Clinical history stays hidden until consent exists for the signed-in hospital.

### 1.2 Experience goals

| Goal | Design response |
|---|---|
| A doctor can orient in under 30 seconds | Short page headers, clear hierarchy, a cue-tailored summary, and no unnecessary navigation depth |
| Safety is never hidden | Live alerts in the visit form, alert blocks in the summary, and explicit error states |
| Consent is a first-class product object | Consent switches in the directory and full-page consent gates on every clinical route |
| Hospital identity is trustworthy | Hospital/doctor context comes from the session and is shown as a persistent chip, never from an editable form field |
| The record is correctable | Inline dose editing, medicine stop/reactivate, and a confirmed erase flow |
| The demo is honest | Synthetic-data disclaimer, fictional seed credentials, and explicit “Memory” labels and fallback states |

### 1.3 Design principles

1. **Consent before content.** No clinical value is shown until the hospital has consent. The gate is a page-level replacement, not a dismissible modal.
2. **Calm authority.** The visual language is editorial and clinical: generous whitespace, restrained colour, precise labels, and no playful decoration.
3. **Deterministic safety.** Alerts are code decisions from PostgreSQL-shaped records, not model suggestions. Design never makes an alert look like a chat opinion.
4. **Progressive disclosure.** The overview explains the product. The directory exposes only demographics and consent. The profile reveals records. The summary compresses the record for the next consultation.
5. **Explicit state.** Every pending, empty, denied, invalid, saved and deleted state has copy and a visual treatment.
6. **One source of copy.** User-facing strings live in `src/data/config.json`; components receive them as props.
7. **No visual noise.** No emojis, no stock photography, no decorative icon library. Icons are inline SVG.
8. **Demo-ready honesty.** When something is demo-only, the interface says so instead of implying production behaviour.

### 1.4 Non-goals

- Real patient data.
- A general-purpose EHR.
- Autonomous diagnosis or prescribing.
- A chat-first clinical assistant.
- A marketing site with lifestyle imagery.
- A mobile-native application.

---

## 2. Users and context

### 2.1 Primary user: OPD clinician at a hospital

A clinician at a participating hospital, working in a short consultation slot. They need the previous diagnoses, active medicines, allergies and recent tests without hunting through paper files. They may be at a desktop workstation, sometimes on a tablet, often in bright clinical lighting. They enter records under the signed-in hospital identity; doctors are directory names for attribution, not logins.

Design implications:

- Dense information must still scan quickly.
- Important safety messages must be visible without scrolling far.
- Actions must be reachable with a mouse or keyboard.
- The active hospital must always be visible.

### 2.2 Secondary user: patient

Patients sign in with Google and own their record and consent. They edit their own profile, approve or reject access and visit-record requests, review granted hospitals, revoke consent at any time, read their own summary, download their memory, and use “Forget me”. Patient routes never accept another patient's id.

### 2.3 Tertiary user: demo judge or reviewer

They need to understand the problem, the cross-hospital story and the safety value in about three minutes. The overview's product story, four hero metrics and seeded records support that narrative without setup, with no seeded patient details exposed on the public landing page.

### 2.4 Administrator

The dev-only admin sign-in opens `/admin` with a pending-hospital approval queue and table management for hospitals, doctors, patients, consents and clinical records. Admin sessions are exempt from the pending lockout, act through an impersonated doctor for clinical routes and still respect patient consent. Admin sign-in and the dashboard stay disabled in production.

---

## 3. Brand and visual language

### 3.1 Brand system

| Element | Value |
|---|---|
| Name | MyCureSync |
| Mark | A white disc on an emerald tile, with a C-shaped sync arrow and a medical cross cut out as negative space (C for Cure, arrow for Sync, cross for care) |
| Logo asset | `public/logo/mycuresync-logo.svg` (full tile), `public/logo/mycuresync-mark.svg` (transparent mark, inherits CSS `color`) |
| Tagline | Clinical Continuity |
| Brand colour | `#0E8F63` |
| Tone | Precise, calm, clinically literate, humane |
| Visual reference | Editorial Swiss clinical design: strong typography, hairlines, modular cards, restrained colour |

The mark is geometric rather than illustrative. It appears as the 40px sidebar brand, the 56px login lockup, and the favicon/PWA icon set in `public/`. The full logo is `public/logo/mycuresync-logo.svg` and the transparent mark is `public/logo/mycuresync-mark.svg`; the favicon, Apple touch, Android, maskable, Windows tile and Open Graph assets live at the root of `public/`.

### 3.2 Typography

| Role | Typeface | Usage |
|---|---|---|
| Body and UI | Plus Jakarta Sans | Headings, body, buttons, labels, tables |
| Editorial emphasis | Instrument Serif, italic | The single emphasised word or phrase in a page title |
| Machine/data | JetBrains Mono | IDs, memory spaces, status labels, metric values, terminal-style briefing |

The serif italic is the signature move. It appears only once per page title, for example **travels** in the overview headline or the patient name in a page title. It gives the product an editorial, human quality without turning clinical screens into a magazine.

The mono face signals “structured record” rather than “computer output”: patient IDs, memory space names, small labels, alert codes, and the memory briefing terminal.

Fonts are loaded with `next/font/google`, exposed as CSS variables, and paired with system fallbacks.

### 3.3 Colour

The palette is “Emerald Spring” with clinical signal colours. The primary token is still named `--accent-cobalt` in the CSS for historical continuity; visually it is emerald.

| Token | Light | Dark | Meaning |
|---|---|---|---|
| `--bg-canvas` | near-white mint | near-black green | Page background |
| `--bg-surface` | white | very dark green | Cards, inputs, panels |
| `--bg-elevated` | pale mint | lifted dark green | Table headers, secondary surfaces |
| `--ink-primary` | deep green-black | near-white | Primary text |
| `--ink-secondary` | muted green | pale grey-green | Supporting text |
| `--ink-muted` | soft grey-green | mid grey-green | Labels and metadata |
| `--accent-cobalt` | emerald 35% | emerald 45% | Primary actions, active nav, links |
| `--signal-danger` | deep red | soft red | Allergy clashes, destructive actions |
| `--signal-warn` | amber-brown | amber | Repeat tests, caution |
| `--signal-ok` | green | mint | Consent granted, completed results, active status |
| `--hairline` | 9% ink | 8% white | Dividers and card borders |

Rules:

- Colour is never the only carrier of meaning. Every alert and badge includes text.
- Danger red is reserved for allergy clashes, destructive actions, and hard errors.
- Warning amber is reserved for repeat tests, caution, and pending clinical context.
- Success green is reserved for consent granted, active status, completed results, and positive confirmation.
- The primary emerald is used for action and orientation, not for status.

### 3.4 Surface and atmosphere

The whole app sits over one fixed, full-viewport WebGL2 particle field (`src/components/ui/Antigravity.tsx`, `SiteBackground.tsx`, `src/styles/antigravity.css`). It renders 1000 capsule particles in a transparent canvas over a flat `--bg-canvas` backdrop, with theme-swapped flow palettes (light: `#1D4ED8`, `#DC2626`, `#B45309` with `lightMode`; dark: `#2C64ED`, `#F84240`, `#FFD200`) and no radial background gradient. The field auto-drifts, repels and rings around the pointer, and emits click ripples via `colorMode="flow"`, `fieldMode="repel"`, `clickRipple` and `interactive`. The wrapper sits at `z-index: -1` with `pointer-events: none`; the field pauses when hidden/off-screen and renders a static frame for `prefers-reduced-motion`.

The landing hero has no border, shadow, glow gradients or decorative glow layers: it is fully transparent so the Antigravity particles remain visible behind the headline and CTAs. There are no radial washes, pointer glow, orbs or ribbons in the hero.

Cards use a surface colour, a full hairline border, a low ambient shadow, and a large radius. Story cards add a tonal label dot and soft gradient rather than one-sided accent borders. On pointer hover, a radial spotlight follows the cursor and a thin emerald rim appears. These interactions are disabled for reduced-motion users.

### 3.5 Content disclaimers

The synthetic-data disclaimer is always visible in the page footer and on the login page. The summary includes a clinical safety disclaimer. The app never presents itself as a medical device.

---

## 4. Information architecture

### 4.1 Routes

| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Product story, hero metrics, comparison and value proposition |
| `/login` | Public | Patient Google sign-in and hospital email + password sign-in |
| `/register` | Public | Hospital self-registration (pending admin approval) |
| `/pending` | Pending hospital | Waiting screen for unapproved hospitals |
| `/patients` | Hospital session | Patient directory and consent management |
| `/patients/[id]` | Hospital session + consent | Longitudinal profile, memory profile and record correction |
| `/patients/[id]/visit` | Hospital session + consent | Structured visit capture (submitted as a pending request) |
| `/patients/[id]/summary` | Hospital session + consent | 30-second briefing, alerts and memory questions |
| `/visits/new`, `/summaries` | Hospital session | Consented-patient pickers for visit and summary hubs |
| `/patient/*` | Patient session | Own profile, requests, hospitals, summary and memory export |
| `/hospital/doctors` | Hospital session | Manage the hospital's doctor directory |
| `/admin` | Dev-only admin | Pending-hospital approvals and table management |
| `/api/*` | Session and route-specific consent | JSON API used by interactive components |

The root 404 is a branded not-found page, not the default Next.js screen.

### 4.2 Navigation model

The primary navigation is a fixed left sidebar with a collapsed icon rail by default. Items are filtered by principal (`src/lib/nav-items.ts`):

| Audience | Visible items |
|---|---|
| Signed out | Overview, Login |
| Hospital / admin | Overview, Patients & Consent, New Visit (`/visits/new`), 30s Summary (`/summaries`); plus Manage doctors (`/hospital/doctors`) for both and Admin dashboard (`/admin`) for admin only |
| Patient | Overview, My profile, Requests, My summary, My hospitals |

Behaviour:

- The rail starts collapsed at `5.5rem` and expands to `18rem`; the expansion state is stored under `mycuresync_sidebar_expanded`.
- New Visit and 30s Summary open dedicated patient-picker hubs rather than carrying a selected patient in the URL.
- Active state is derived from the pathname.
- On screens up to `1040px`, expanding the sidebar overlays content instead of shrinking the page.
- The sidebar shows the active hospital or patient name with the connection beacon; when signed out it shows “Signed out”.
- The theme toggle and sign-out action live at the bottom of the rail. The dev-only Admin login button appears only when enabled and signed out.

### 4.3 Trust boundaries

The UI makes these boundaries explicit:

- The hospital is resolved from the authenticated doctor profile, not a form field.
- The selected patient in localStorage is a convenience, not an authorization token.
- The server checks session and consent on every page and API call.
- The patient directory shows demographics and consent only; clinical records are not included in the list response.
- Without consent, the clinical pages render a full-page consent gate and no records.

---

## 5. Layout system

### 5.1 Application shell

```
+--------------------------------------------------------------------------------+
|  rail  |  main container                                                       |
|        |                                                                        |
|  CT    |  page header                                                           |
|  00    |  badge / title / subtitle / actions                                    |
|  01    |                                                                        |
|  02    |  page content                                                          |
|  03    |  cards, tables, grids, forms                                           |
|  04    |                                                                        |
|  05    |                                                                        |
|        |                                                                        |
| hosp   |                                                                        |
| theme  |                                                                        |
| out    |  footer                                                                |
+--------------------------------------------------------------------------------+
```

- The sidebar is fixed.
- `body` padding follows the current sidebar width.
- The main container is full-bleed with `1.75rem 1.5rem 4rem` padding on desktop.
- Content is not constrained to a narrow centred column; the app is designed for wide clinical workstations.
- The footer sits at the bottom of the viewport when content is short.

### 5.2 Grids

| Class | Desktop | Behaviour |
|---|---|---|
| `grid-2` | 2 equal columns | Collapses to 1 column at 680px |
| `grid-3` | 3 equal columns | 1 column at 680px |
| `grid-4` | 4 equal columns | 2 columns at 960px, 1 at 680px |
| `grid-sidebar` | 1.38fr main / 0.62fr side | 1 column at 960px |
| `stack` | Vertical flex | Used for cards and section groups |
| `stack-sm` | Tighter vertical flex | Used for labels, helper copy and actions |

### 5.3 Spacing and radii

| Token | Value | Use |
|---|---|---|
| `--radius-xs` | 6px | Inline code, small chips |
| `--radius-sm` | 10px | Buttons, inputs, alerts |
| `--radius-md` | 14px | Cards, modal |
| `--radius-lg` | 20px | Sidebar shell |
| `--radius-pill` | 9999px | Badges, hospital chip |
| `--shadow-ambient` | soft low shadow | Default card elevation |
| `--shadow-float` | stronger shadow | Hover, modal, toast |

### 5.4 Responsive behaviour

| Breakpoint | Change |
|---|---|
| `1040px` | Expanded sidebar overlays content, width capped to 85vw |
| `960px` | `grid-4` becomes 2 columns; `grid-sidebar` becomes 1 column |
| `960px` | Hero metrics band becomes 2 columns; story sections tighten their gap |
| `760px` | Story sections stack the visual below the copy; orbs soften |
| `680px` | All 2/3/4-column grids become 1 column; hero padding reduces; container padding reduces; ask row and cue input stack |
| `(max-height: 620px)` landscape | Hero min-height and padding compress for short landscape phones |

Tables always sit inside a horizontally scrollable `table-wrap` so clinical columns do not crush on small screens.

---

## 6. Design tokens and CSS architecture

### 6.1 CSS files

| File | Responsibility |
|---|---|
| `src/app/globals.css` | Imports the design system in order |
| `src/styles/base.css` | Tokens, reset, shell, sidebar, typography, cards, grids, buttons, inputs, tables, alerts, footer, toast, scroll choreography, mobile overflow guards, reduced motion |
| `src/styles/overview.css` | Transparent full-height hero, hero metrics band, story sections, previews, story cards, comparison layout, stagger delays |
| `src/styles/antigravity.css` | Antigravity particle canvas sizing and fixed full-viewport backdrop wrapper |
| `src/styles/login.css` | Login/register-specific layout and auth surfaces |
| `src/styles/patients.css` | Consent switch and memory profile topics |
| `src/styles/patient-detail.css` | Visit entries and danger zone |
| `src/styles/new-visit.css` | Dictation control |
| `src/styles/summary.css` | Briefing dashboard, memory sections and topic labels |
| `src/styles/extra.css` | Utility classes, modal, skeleton, auth panel, responsive helpers |
| `src/styles/toastify.css` | Toastify surface alignment |

There is no Tailwind and no CSS-in-JS. The design system is plain CSS with custom properties. This keeps the ported reference design exact and makes the visual language easy to inspect.

### 6.2 Typography scale

| Role | Size |
|---|---|
| Base | 16px |
| Secondary copy | 15px |
| UI/table text | 14px |
| Micro labels and badges | 12px |
| Page title | `clamp(1.75rem, 2.5vw, 2.25rem)` |
| Hero headline | Large display scale defined in `overview.css` |

Headings use tight tracking. Body line-height is 1.55. Mono labels use uppercase tracking for table headers and micro metadata.

### 6.3 Token naming note

`--accent-cobalt` is a legacy name retained from the reference design. It now resolves to emerald. New work should use the token, not hard-code emerald values.

---

## 7. Component library

All shared primitives live in `src/components/ui/primitives.tsx`. Icons are inline SVG through `src/components/ui/Icon.tsx`.

### 7.1 Brand logo

`src/components/brand/BrandLogo.tsx` renders the logo from `public/logo/mycuresync-logo.svg` with `next/image` and `unoptimized`. It is used at 40px in the sidebar and 56px in the login panel lockup. The logo is decorative next to the wordmark, so it carries an empty `alt` and `aria-hidden`.

### 7.2 Page header

Anatomy:

- optional badge;
- `h1` title;
- optional serif emphasis span;
- optional subtitle;
- optional action cluster on the right;
- bottom hairline separator.

The header is the main orientation device. It repeats the active hospital or patient context through badges and actions.

### 7.3 Card

Anatomy:

- header, body and optional footer;
- hairline border, surface background, ambient shadow;
- optional hover lift and pointer spotlight;
- optional scroll reveal (`zoom-in` or `zoom-out`).

Cards are the main content container. Nested cards are used for visit entries and demo steps, but nesting is deliberately limited to preserve hierarchy.

### 7.4 Badge

Variants:

- default: neutral metadata;
- primary: emerald context or active state;
- success: consent, active, completed;
- warning: repeat test, caution;
- danger: allergy, destructive context.

All badges are pill-shaped and use mono text. Badges never rely on colour alone because they always contain words.

### 7.5 Button

| Variant | Use |
|---|---|
| Primary | Main action: sign in, save visit, generate briefing |
| Outline | Secondary navigation and low-risk actions |
| Secondary | Alternative actions and quick questions |
| Danger | Erase history and destructive confirmation |
| Small | Table actions, presets, quick asks |
| Full width | Auth and footer actions |

Buttons have a 2.6rem default height, 2.15rem small height, 1px border, and a subtle lift on hover. Focus must remain visible through the browser focus ring and the input focus style.

### 7.6 Alert box

Variants: neutral, danger, warning, success.

Used for:

- allergy clashes and repeat-test alerts;
- consent warnings;
- OAuth configuration warnings;
- security notes;
- comparison content on the overview;
- clinical disclaimers.

Alert boxes may carry a title. The title is bold and the body remains readable at 15px.

### 7.7 Form field

Anatomy:

- label with optional `*`;
- optional inline action, such as a dictation button;
- input, select or date control;
- optional field-level error in danger red.

Inputs are 2.6rem tall, use the elevated surface, and gain an emerald border and soft focus ring on focus. Errors use explicit text, not colour alone.

### 7.8 Table

- Header row uses elevated background and mono uppercase labels.
- Rows use hairlines and an emerald-tinted hover.
- Tables are wrapped in a horizontal scroll container.
- Inline controls, such as dose inputs and consent switches, sit inside cells.
- Empty tables show a centred empty state spanning all columns.

### 7.9 Consent switch

- Implemented as a real button with `role="switch"` and `aria-checked`.
- The track and thumb change colour and position.
- The adjacent badge says “Granted” or “Revoked”.
- The switch is disabled while the consent request is pending.
- The accessible label includes the hospital name.

### 7.10 Modal

- Used only for the destructive “Forget me” confirmation.
- Rendered through a React portal into `document.body`.
- Backdrop blur and dark overlay.
- `role="dialog"`, `aria-modal="true"` and an accessible label.
- Clicking the backdrop closes the modal.
- Buttons are disabled while deletion is pending.

Known gap: focus is not trapped inside the modal and Escape is not wired to close it. A production pass should add both.

### 7.11 Toast

Powered by `react-toastify`.

- Position: bottom-right.
- Auto-close: 2800ms.
- Draggable, pause on hover, click to close.
- Used for success, info and error feedback after mutations.
- Toast copy is short and action-specific.

### 7.12 Terminal

A mono, elevated panel used for machine-shaped clinical text:

- structured memory fact preview in the visit form;
- briefing output in the summary;
- “What do you remember?” answer.

It is intentionally not a chat bubble. The visual metaphor is a clinical note or memory console, not a conversational assistant.

### 7.13 Empty state

Centred, muted text used for:

- no patients match the filter;
- no visits;
- no medicines;
- no allergies;
- no tests;
- no briefing facts;
- no memory answer yet.

### 7.14 Footer

- Product name and synthetic demo note.
- Disclaimer.
- Links to the main screens.
- Sits at the bottom of the shell.

---

## 8. Screen specifications

### 8.1 Overview (`/`)

Purpose: explain the product story and launch the demo without exposing seeded patient details.

Layout:

1. Full-height transparent hero stage (`min-height: calc(100svh - 3.5rem)`) centred over the global Antigravity particle backdrop with no hero gradients, glow layers, orbs or ribbons; the field reacts to the pointer and click ripples.
2. Two badges: `PS-01 · Cross-Hospital Continuity`, `Consent-Gated Memory`.
3. Bengali headline label followed by the English headline with serif `travels`.
4. Subtitle naming SSKM, NRS, Medical College and private facilities.
5. Primary and outline CTAs plus a scroll cue to `#story`.
6. Hero metrics band (4 cards, 2x2 at 960px, 1 column at 680px, large mono values): synthetic patient count from the repository, 30-second briefing target, allergy guardrail, duplicate-lab window from alert config.
7. Narrative story intro and three alternating sections (Capture, Approve, Recall) with large indices, bilingual kicker labels, body copy, inline points, preview blocks and story cards. Story visuals use subtle scroll parallax.
8. Today vs MyCureSync comparison using alert boxes for the product's safety values.
9. Disclaimer.

Data sources:

- patient count from the patient repository;
- repeat-test window from alert config;
- all copy and Bengali labels from `pages.overview` in `src/data/config.json`.

Design notes:

- No featured patient, allergy, lab, memory space or demo-flow block appears on the public landing page.
- Scrolling uses `fade-up` reveals with stagger delays; all decorative motion is disabled under reduced motion.
- The hero surface itself stays transparent so the animated Antigravity background remains visible across the whole page.

### 8.2 Login (`/login`)

Purpose: establish patient or hospital identity.

Layout:

1. Page header with the MyCureSync badge and synthetic-data disclaimer.
2. Two auth panels sharing a full-border card surface (no one-sided accent border): patient Google sign-in and hospital email + password sign-in, with a link to `/register`.
3. Hospital registration at `/register` creates a pending account; unapproved hospitals see `/pending`.
4. Error alerts for Auth.js and hospital-credential failures.
5. Security notes and local setup help (gated out of production).

States:

- already signed in → redirect by role (`/patients` for hospital, `/patient` for patient);
- unknown Google email → creates a patient profile with blank age/sex for completion at `/patient`;
- pending sign-in → “Redirecting to Google…”;
- wrong hospital password → inline error;
- unapproved hospital → `/pending`;
- production hides developer setup notes; admin sign-in remains dev-only.
- Error copy is human and actionable.

### 8.3 Patient directory (`/patients`)

Purpose: select a patient and manage hospital consent.

Layout:

1. Page header with active hospital badge.
2. Card with search filter and table.
3. Columns: Patient ID, Full name, Age, Memory space, Hospital consent, Actions.
4. Consent switch and status badge.
5. Actions: History, 30s Summary.
6. Consent note below the table.

States:

- filtered empty state;
- pending consent toggle;
- granted/revoked badge;
- no session → redirect to login.

Design notes:

- The directory is deliberately not a clinical dashboard. It exposes demographics and consent only.
- The memory space is shown as a mono code to reinforce isolation.
- Consent can be toggled without leaving the directory, then the server component refreshes.

### 8.4 Patient profile (`/patients/[id]`)

Purpose: inspect and correct the longitudinal record.

Layout:

- Page header with patient ID badge, name, age/sex, memory space, New Visit and Summary actions.
- Two-column `grid-sidebar`.
- Left column:
  - Recorded hospital visits.
  - Each visit shows date, hospital, doctor, reason, diagnosis, and badges for allergies, tests and medicines.
  - Medications table with inline dose editing, prescribed-at hospital/date, status and stop/reactivate action.
- Right column:
  - Recorded allergies as danger alerts, including recorded date, hospital and drug group.
  - Recent tests as warning alerts with date, hospital and result.
  - Danger zone card for “Forget me”.

States:

- consent missing → full-page consent gate;
- no records → empty states;
- pending medicine update;
- delete confirmation modal;
- deleted → redirect to directory.

Design notes:

- Active medicines are visually distinct from stopped medicines.
- Dose editing occurs inline on blur; there is no separate edit page.
- The danger zone is isolated in the sidebar, visually separated from normal corrections.
- “Forget me” is explicit, confirmed, and irreversible in the copy.

### 8.5 New visit (`/patients/[id]/visit`)

Purpose: capture a structured OPD visit without losing safety context.

Layout:

- Page header with patient name/age and hospital badge.
- `grid-sidebar`:
  - Main: OPD consultation form.
  - Side: structured memory fact preview, memory indexing note.
- Form fields:
  - Visit date.
  - Reason for visit, with dictation action.
  - Clinical diagnosis, with dictation action.
  - Medicine name, dose/frequency, status.
  - Allergies, comma-separated.
  - Diagnostic/lab test.
- Demo presets when enabled.
- Live alert area.
- Footer actions: pre-save safety check, save visit and view summary.

Behaviour:

- Live checks run after a 400ms debounce once any clinical field has content.
- Checks are advisory and do not block editing.
- Save validates date, reason, diagnosis and dose.
- On success, the visit is submitted as a pending approval request; nothing is inserted until the patient approves it in their request inbox, then the summary shows it.
- The fact preview shows one dated hospital fact per line.
- Voice dictation uses the browser Web Speech API with an `EN` / `বাংলা` (`en-IN` / `bn-IN`) toggle; Bengali text is saved verbatim.
- Photo extraction is feature-flagged off.

States:

- consent missing → consent gate;
- validation errors under fields;
- live alert area empty or populated;
- saving state;
- voice unsupported message;
- memory note explaining asynchronous indexing.

Design notes:

- The hospital is shown but never editable.
- The form is intentionally one screen; the doctor should not navigate away to check safety.
- Presets support a repeatable demo without changing the clinical form.

### 8.6 Summary (`/patients/[id]/summary`)

Purpose: compress the record into a 30-second briefing.

Layout:

1. Page header with warning badge and hospital.
2. Cue bar with reason for visit and “Generate briefing”.
3. Alert grid: allergy clash and repeat test, or a neutral “no alerts” panel.
4. Two-column dashboard:
   - "From memory" card: deterministic briefing tiles ("Where things stand", "Next steps", "Last visit", "Earlier episodes", "Lessons", collapsible "What is known"), each topic label underlined; reply-grounded citations where available; clinical disclaimer.
   - "What do you remember?" card: free-text question form, Ask button with busy state, quick questions (one in Bengali), and an answer terminal with source citations or an honest "nothing stored" reply.
   - Patient memory profile card with lasting/current traits grouped by topic and clash warnings.

Data behaviour:

- Initial summary is built on the server from the latest visit reason; alerts stay pure PostgreSQL/code.
- Generating a new briefing calls the summary API with the cue; `briefingFull()` supplies episodes, lessons and intentions.
- Memory answers use `ask()` with citations; the deterministic demo memory is a fallback.
- Consent is checked before any memory call; without consent the page shows the consent gate.

Design notes:

- Briefing content is labelled tiles and sections, not a wall of prose.
- Alerts appear before the briefing so safety is the first thing scanned.
- The disclaimer prevents the summary from being read as a diagnosis.

### 8.7 Not found

A branded 404 page with the MyCureSync seal, a short header, and a link back to the patient directory. It uses the same shell tokens and typography.

### 8.8 Consent gate

A standalone page header plus a constrained card:

- title “Consent required”;
- hospital-specific body copy;
- neutral alert;
- link to manage consent in the directory.

It is not a modal because consent is a hard access boundary and should not be dismissible while leaving the protected page visible underneath.

---

## 9. Core user flows

### 9.1 Sign in and orient

```
/login
  -> Google OAuth or development demo
  -> doctor resolved by email from seed
  -> hospital resolved from doctor profile
  -> /patients
  -> active hospital chip in sidebar
```

### 9.2 Grant consent

```
/patients
  -> toggle hospital consent
  -> PUT /api/patients/[id]/consent
  -> toast: granted or revoked
  -> router.refresh()
  -> profile and summary become readable or gated
```

### 9.3 Record a visit

```
/patients/[id]
  -> New Visit
  -> fill or load demo preset
  -> live check after debounce
  -> save
  -> POST /api/patients/[id]/visits
  -> toast: visit saved
  -> /patients/[id]/summary
```

### 9.4 Retrieve and continue

```
summary
  -> alerts evaluated against latest visit
  -> briefing tailored to cue
  -> doctor sees prior allergy and repeat test
  -> doctor proceeds with informed decision
```

### 9.5 Correct a medicine

```
profile -> medications table
  -> edit dose on blur or stop/reactivate
  -> PATCH /api/medicines/[id]
  -> toast
  -> router.refresh()
  -> status and memory-facing record update
```

### 9.6 Ask the record

```
summary -> “What do you remember?”
  -> question or quick ask
  -> POST /api/patients/[id]/memory
  -> deterministic intent answer
  -> terminal answer with source label
```

### 9.7 Erase history

```
profile -> danger zone
  -> “Forget me”
  -> confirmation modal
  -> DELETE /api/patients/[id]/history
  -> toast
  -> /patients
  -> record no longer readable
```

---

## 10. Clinical safety design

### 10.1 Allergy guardrail

- Allergy groups are explicit in config: penicillin, sulfa, NSAID.
- A new medicine name is normalised and checked against the recorded allergy and its group members.
- Alert severity is danger.
- The message names the medicine, the allergy group, the recorded date and the hospital.
- The alert appears in the visit form and the summary.

### 10.2 Repeat-test guardrail

- Same test name within 30 days triggers a warning.
- The message includes the prior date, hospital and result.
- The alert is advisory, not blocking.
- The window is configurable in `alerts.repeatTestWindowDays`.

### 10.3 Safety wording

- Alerts are titled with their type, not just a colour.
- The summary disclaimer says alerts support the doctor’s decision and do not replace it.
- The app never says a prescription is safe because no alert fired.
- Clinical copy avoids certainty where the system only has partial data.

### 10.4 Consent and erasure

- Consent is required before any clinical read or write.
- The consent gate is explicit about the hospital.
- The erase flow names the patient and lists the record types that will be deleted.
- The confirmation action is danger-styled and irreversible.

---

## 11. Content and voice

### 11.1 Voice

- Calm, precise and clinically literate.
- Short sentences.
- No hype, no emojis, no exclamation marks.
- Prefer “recorded”, “granted”, “revoked”, “completed”, “ordered”.
- Use “doctor” and “hospital” consistently.
- Explain the safety boundary without alarming the user.

### 11.2 Copy ownership

All user-facing strings live in `src/data/config.json` under `meta`, `brand`, `navigation`, `footer`, `common`, `pages`, `memory` and `alerts`. Components receive strings as props. This avoids hidden copy in JSX and makes the demo content auditable.

### 11.3 Placeholder and empty copy

- Placeholders show realistic clinical examples, not lorem ipsum.
- Empty states explain what is missing and what to do next.
- Error states name the problem and the next action.
- Toasts confirm the mutation in one sentence.

### 11.4 Localisation

The interface is primarily English with Bengali labels on the landing hero, metrics and story sections (`page.overview.bengali*`), Bengali quick-question copy in the summary ask box, and bilingual `en-IN` / `bn-IN` voice dictation that saves Bengali words verbatim. Other page headings remain English; full UI translation is not implemented.

---

## 12. Accessibility

### 12.1 Implemented

- Semantic page headings and table headers.
- Form labels associated with inputs.
- `role="switch"` with `aria-checked` for consent.
- Accessible names for icon-only buttons.
- `aria-expanded` and `aria-controls` on the sidebar toggle.
- `role="dialog"` and `aria-modal="true"` on the erase modal.
- Collapsed sidebar labels are visually hidden but remain available to screen readers.
- Keyboard reachability for buttons, links, inputs and switches.
- Visible focus styling on inputs and browser focus rings on buttons.
- Reduced-motion support for scroll reveal, pointer spotlight, parallax and the Antigravity backdrop (static frame).
- Tables scroll horizontally rather than clipping.

### 12.2 Known gaps

- The erase modal does not trap focus or close on Escape.
- The pulsing hospital beacon is not disabled under reduced motion.
- No formal contrast audit has been run.
- The toast container uses a fixed light theme.
- There is no skip-to-content link.
- Voice dictation depends on browser support and microphone permission.
- The app has no automated accessibility tests.

These are acceptable for the prototype but should be closed before production.

---

## 13. Motion

| Motion | Where | Behaviour |
|---|---|---|
| Antigravity backdrop | Whole app, fixed behind content | WebGL2 capsule-particle field with theme-swapped flow palette, auto-drift, pointer repel/ring interaction and click ripples; pauses off-screen/hidden and renders static under reduced motion |
| Scroll reveal | `data-scroll="zoom-in"` / `zoom-out"` / `fade-up"` | IntersectionObserver adds `is-visible` at 2% threshold with `-24px` bottom margin; elements unobserve after reveal |
| Story stagger | Landing story/metrics `[data-scroll]` children | Small transition delays (60–200ms) sequence headings, copy, points and cards |
| Parallax | Story orbs/visuals | Scroll-linked translate in the shared rAF loop, clamped to ±36px |
| Card spotlight | Cards on pointer move | Radial emerald light follows the cursor |
| Card hover | Hover cards | 4px lift, float shadow, border rim |
| Beacon pulse | Sidebar hospital/patient chip | 2.4s scale/opacity pulse |
| Toast | Mutation feedback | 250ms slide/fade |
| Skeleton | Utility class | Shimmer, available for future loading states |

All non-essential motion (reveals, parallax, card spotlight, Antigravity animation and cursor following) is disabled when `prefers-reduced-motion: reduce` is set, except the beacon pulse, which is a known gap.

---

## 14. State and feedback matrix

| State | Visual | Copy source |
|---|---|---|
| Loading auth redirect | Disabled button with “Redirecting to Google…” | `pages.login.signingIn` |
| OAuth not configured | Warning alert + dev demo button | `pages.login.oauthMissing*` |
| Not provisioned | Danger alert on login | `pages.login.errorMessages.not-provisioned` |
| Unauthorized API | Toast error | `common.errors.UNAUTHORIZED` |
| Consent missing | Full-page consent gate | page-specific `consentGate*` |
| Consent granted/revoked | Toast + refreshed badge | `common.toasts.consent*` |
| Validation failure | Field errors + toast | `validation` copy + `common.errors.VALIDATION_FAILED` |
| Empty directory | Centred empty row | `pages.patients.empty*` |
| No records | Empty state in card | page-specific `no*` |
| Live alerts | Alert boxes under form | `alerts` templates |
| No alerts | Neutral alert | page-specific `noAlerts` |
| Saving | Disabled primary action | button label |
| Medicine pending | Disabled row controls | — |
| Deleted | Toast + redirect | `common.toasts.historyDeleted` |
| 404 | Branded not-found page | config brand and nav |
| Unknown API error | Toast error | `common.errors.UNKNOWN` |

---

## 15. Data and implementation mapping

### 15.1 Single source of copy and seed data

`src/data/demo_data_config.json` contains:

- meta, brand, theme, navigation and footer;
- common errors, toasts and status labels;
- every page’s copy;
- two hospitals, two doctors, three patients and six consent rows;
- two visits, five medicines, two allergies and four diagnostic tests;
- memory templates and intent keywords;
- alert drug groups and message templates;
- feature flags.

The config is validated with Zod in `src/lib/config/schema.ts` and loaded server-side in `src/lib/config/load.ts`.

### 15.2 Repository layer

| Repository | Responsibility |
|---|---|
| `doctors.ts` | Hospitals, doctors, email lookup, hospital resolution |
| `patients.ts` | Patients, consent, per-hospital patient list |
| `clinical.ts` | Visits, medicines, allergies, tests, visit creation, medicine correction, history deletion |

The repositories currently read and write `src/lib/server/demo-store.ts`, an in-memory clone of the seed. This is why mutations reset when the server restarts.

### 15.3 API and session

- Auth.js resolves the session identity (Google patient or hospital credentials).
- `src/lib/session.ts` re-resolves the patient or hospital from the data layer on each request.
- `src/lib/api-helpers.ts` enforces role, pending status and consent and normalises errors.
- `src/lib/validation.ts` defines request schemas.
- `src/lib/api-client.ts` is the typed browser client.
- Server mutations are followed by `router.refresh()` so server components re-render.

### 15.4 Current integration

- Clinical records live in Neon/PostgreSQL behind repository interfaces.
- Geniffy is the memory layer behind `src/lib/memory.ts`, with deterministic demo memory as `auto` fallback.
- Hospital/doctor mapping is database-backed; doctors are directory names, not logins.
- Auth.js uses Google for patients and hospital email + password for hospitals; the dev-only admin sign-in stays disabled in production.

---

## 16. Design QA checklist

Use this checklist before a demo or release:

- [ ] Every page has a clear title, context badge and next action.
- [ ] Consent gate appears for a hospital without consent on profile, visit and summary.
- [ ] The active hospital is visible in the sidebar and page header.
- [ ] Allergy clash appears before saving a conflicting medicine.
- [ ] Repeat test warning includes date, hospital and prior result.
- [ ] Summary alerts are evaluated against the latest visit.
- [ ] A stopped medicine is visually distinct and can be reactivated.
- [ ] Inline dose update succeeds and refreshes the row.
- [ ] “Forget me” requires confirmation and redirects after deletion.
- [ ] Empty states are present for patients, visits, medicines, allergies, tests and memory.
- [ ] Toast feedback appears for every mutation.
- [ ] Dark mode has no unreadable text or invisible borders.
- [ ] Collapsed sidebar remains keyboard accessible.
- [ ] Tables scroll instead of clipping on narrow screens.
- [ ] Reduced-motion users see content without reveal animation.
- [ ] The synthetic-data disclaimer is visible.
- [ ] No emojis appear in the UI.
- [ ] No clinical text is logged to the console.

---

## 17. Future design work

1. Database-backed loading and error states, including skeletons and retry.
2. Real consent capture by the patient, with audit history.
3. Role-based views for doctor, administrator and patient.
4. Bengali localisation and typography validation.
5. Focus trapping and Escape handling for the erase modal.
6. Skip-to-content link and full keyboard audit.
7. Reduced-motion handling for the beacon pulse.
8. Mobile-specific navigation and touch target audit.
9. Print/export view for the 30-second summary.
10. Geniffy-backed memory with source citations and latency states.
11. Voice dictation browser coverage and fallback UX.
12. Prescription photo extraction, if the stretch goal is funded.
13. Contrast audit for both themes.
14. Formal usability testing with OPD clinicians.

---

## 18. Key implementation files

| Area | Files |
|---|---|
| App shell | `src/app/layout.tsx`, `src/app/(site)/layout.tsx` |
| Navigation | `src/components/shell/SiteNav.tsx`, `SiteFooter.tsx` |
| Brand | `src/components/brand/BrandLogo.tsx`, `public/logo/*`, `public/favicon.ico`, `public/site.webmanifest` |
| Metadata | `src/app/layout.tsx`, `public/og-image.png`, `public/browserconfig.xml` |
| Design tokens | `src/styles/base.css`, `src/styles/extra.css` |
| UI primitives | `src/components/ui/primitives.tsx`, `Icon.tsx` |
| Motion and theme | `src/components/ui/Motion.tsx`, `src/components/theme/*` |
| Feedback | `src/components/feedback/AppToastContainer.tsx`, `src/lib/client/notify.ts` |
| Auth | `src/auth.ts`, `src/lib/session.ts`, `src/components/auth/*` |
| Patients | `src/components/patients/*` |
| Visits | `src/components/visits/VisitForm.tsx` |
| Summary | `src/components/summary/SummaryPanel.tsx` |
| Data | `src/data/demo_data_config.json`, `src/lib/config/*`, `src/lib/repositories/*` |
| Logic | `src/lib/alerts.ts`, `src/lib/summary.ts`, `src/lib/visit-facts.ts`, `src/lib/memory/demo.ts` |
| API | `src/app/api/**` |

---

MyCureSync’s design is intentionally restrained: the product’s value is not visual novelty, but the confidence that the next doctor can see the whole story, recognize a risk in time, and act with consent. Every screen should protect that promise.
