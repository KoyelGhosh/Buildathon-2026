# API

All routes except the Auth.js endpoints require a session. There are two account types: patients (Google sign-in, own row only) and hospitals (email + password). Clinical hospital routes also require patient consent for the signed-in hospital; patient routes always read the row resolved from the session email and never accept another patient's id. The dev-only admin session acts through its impersonated doctor's hospital.

Authentication uses Auth.js:

| Route | Does |
|---|---|
| `GET/POST /api/auth/[...nextauth]` | Auth.js sign-in, callback and session endpoints (Google = patient, `hospital` Credentials = hospital, dev-only `admin`) |
| `POST /api/auth/register-hospital` | Register a hospital (pending approval); password stored scrypt-hashed; `409` on duplicate email |

## Hospital routes (hospital session; patient sessions get `403 FORBIDDEN`)

| Route | Input | Does |
|---|---|---|
| `GET /api/me` | none | Signed-in principal: `{ role, patient }`, `{ role, hospital }`, or `{ role: "admin", ... }` |
| `GET /api/patients` | `limit`, `offset` query params | Patient list with name, age, sex, summary and consent flag |
| `GET /api/patients/[id]` | none | Patient, consent flag and records; `records` is `null` without consent |
| `POST /api/patients/[id]/consent-requests` | none | Ask the patient for access; `201 {requestId, status}`; `409` if consent is already granted or a request is pending |
| `GET /api/patients/[id]/visits` | `limit`, `offset` query params | Visit history; requires consent |
| `POST /api/patients/[id]/visits` | see `docs/fields.md` | Creates a pending `record` approval request, not a visit; `201 {requestId, status}`; `409` if one is already pending. Consent is granted when the patient approves |
| `POST /api/patients/[id]/check` | date, medicine, allergy, test | Live alerts and fact preview; saves nothing; requires consent |
| `POST /api/patients/[id]/summary` | `{ "reason": string }` | Records, alerts and 30-second briefing plus the `memory` block (`{ provider, text, episodes, lessons, intentions }` from Geniffy `briefingFull({ cue })`, or demo fallback); requires consent |
| `POST /api/patients/[id]/memory` | `{ "question": string }` | "What do you remember?" answer via Geniffy `ask()` with optional `citations`, or demo fallback; requires consent |
| `DELETE /api/patients/[id]/history` | none | Delete the patient's records and erase the Geniffy space; returns `{ deleted, memoryErased, memoryStatus }`; requires consent |
| `PATCH /api/visits/[id]` | visit fields | Edit a visit and re-add its Geniffy source under the same `visit-<id>` externalId; creator hospital only (`403 FORBIDDEN` otherwise) and consent required; returns the visit plus `memoryStatus` |
| `DELETE /api/visits/[id]` | none | Delete a visit (medicines/tests cascade) and its Geniffy source; returns `{ deleted, memoryStatus }`; creator hospital only and consent required |
| `PATCH /api/medicines/[id]` | `{ "status"?: "active" \| "stopped", "dose"?: string }` | Stop/reactivate a medicine or change a dose and re-add the parent visit's Geniffy source; returns `{ id, memoryStatus }`; consent and the parent visit's creator hospital required |
| `GET /api/hospital/requests` | none | Approval requests sent by the signed-in hospital, all statuses |
| `GET/POST /api/hospital/doctors` | create: `{ "name", "email", "department" }` | The session hospital's own doctor directory (doctors are attribution, not logins) |
| `PATCH/DELETE /api/hospital/doctors/[id]` | patch: `{ "name"?, "email"?, "department"? }` | Edit/delete a directory doctor of the session hospital |

## Patient routes (patient session; all other roles get `403 FORBIDDEN`)

| Route | Input | Does |
|---|---|---|
| `GET /api/patient/me` | none | The signed-in patient's own row |
| `PATCH /api/patient/me` | `{ "name"?, "age"?, "sex"?, "summary"? }` | Edit the signed-in patient's own profile; email is read-only |
| `GET /api/patient/requests` | none | Pending access/record requests for the signed-in patient |
| `POST /api/patient/requests/[id]/decide` | `{ "decision": "approve" \| "reject" }` | Approve grants consent (`access`) or executes the stored visit payload (`record`, also granting consent if missing) and then saves the visit to the patient's Geniffy space (`memoryStatus`); reject writes nothing to PostgreSQL or Geniffy. Only the request's own patient can decide; `409` after a decision |
| `GET /api/patient/consents` | none | Hospitals that currently hold the patient's consent |
| `DELETE /api/patient/consents/[hospitalId]` | none | Revoke consent, effective immediately |
| `POST /api/patient/summary` | `{ "reason": string }` | 30-second summary built from the patient's own records, plus the `memory` block (`{ provider, text, episodes, lessons, intentions }` from Geniffy `briefingFull({ cue })`, or demo fallback) |
| `POST /api/patient/memory` | `{ "question": string }` | Geniffy `ask()` answer with citations for the patient's own memory space, or demo fallback |
| `GET /api/patient/memory/export` | none | Own memory download as a JSON attachment (`mycuresync-memory-<id>.json`): Geniffy `export()` for the signed-in patient's space, or the demo PostgreSQL export; no patient id parameter, patient session only; `503 MEMORY_UNAVAILABLE` when forced Geniffy fails |

## Development-only routes

| Route | Input | Does |
|---|---|---|
| `POST /api/memory/sync` | none | Backfill every PostgreSQL visit into its patient's Geniffy space under `visit-<id>`; returns `{ provider, patients, visits, saved, unavailable }`. Used by `npm run memory:sync`; returns `403 FORBIDDEN` in production builds |

## Admin routes (dev-only admin session)

| Route | Input | Does |
|---|---|---|
| `POST /api/admin/hospitals/[id]/approve` | `{ "name": string }` | Approve a pending hospital under the given display name; admin session required (`401` unauthenticated, `403 FORBIDDEN` for non-admin sessions) |
| `POST /api/admin/hospitals/[id]/reject` | none | Reject a pending hospital: deletes the hospital and its doctors; `409` if approved or visits exist; admin session required |
| `GET /api/admin/hospitals` | none | List all hospitals; admin session required. There is no create endpoint — hospitals self-register at `/register` |
| `PATCH /api/admin/hospitals/[id]` | `{ "name"?, "code"?, "approved"? }` | Edit a hospital or grant/revoke approval (`409` on duplicate code); admin session required |
| `GET/POST /api/admin/doctors` | create: `{ "name", "email", "hospitalId", "department", "role"? }` | List all doctors / create one (`409` on duplicate email, `400` on unknown hospital); admin session required |
| `PATCH/DELETE /api/admin/doctors/[id]` | patch: any doctor fields | Edit a doctor / delete one (`409` if the doctor has visits or is the admin session's own doctor); admin session required |
| `GET/POST /api/admin/patients` | create: `{ "name", "age", "sex", "summary"?, "createdAt"? }` | List all patients (directory data) / create one; admin session required |
| `PATCH/DELETE /api/admin/patients/[id]` | patch: patient fields | Edit a patient / delete one with all history (FK cascade); admin session required |
| `PUT /api/admin/consents` | `{ "patientId", "hospitalId", "granted" }` | Grant or revoke consent for any patient/hospital pair (audited); admin session required |
| `GET /api/admin/patients/[id]/clinical` | none | Visits, medicines, allergies and tests for one patient; admin session + patient consent for the admin's hospital required (`403 FORBIDDEN_CONSENT`) |
| `POST /api/admin/patients/[id]/allergies` | `{ "name", "severity"?, "recordedAt" }` | Add an allergy; admin session + consent required |
| `POST /api/admin/patients/[id]/tests` | `{ "visitId", "name", "date", "result"?, "status"? }` | Add a test attached to one of the patient's visits (`400` if the visit belongs to another patient); admin session + consent required |
| `PATCH/DELETE /api/admin/tests/[id]` | patch: test fields | Edit or delete a test; admin session + consent required |
| `DELETE /api/admin/visits/[id]` | none | Delete a visit (its medicines/tests cascade); admin session + consent required |
| `DELETE /api/admin/medicines/[id]` | none | Delete a medicine; admin session + consent required |
| `DELETE /api/admin/allergies/[id]` | none | Delete an allergy; admin session + consent required |

## Pagination

`GET /api/patients` and `GET /api/patients/[id]/visits` accept `limit` and `offset` query params:

- `limit`: integer from 1 to 100, default 50.
- `offset`: integer from 0 up, default 0.

Both return a `pagination` object:

```json
{ "pagination": { "limit": 50, "offset": 0, "total": 3, "hasMore": false } }
```

An offset beyond the end returns an empty list with status 200. Unknown query params or invalid values return `400 VALIDATION_FAILED`. Visits are ordered newest first with a stable tie-breaker (`date DESC, created_at DESC, id DESC`).

## Validation and body limits

- Request bodies must be valid JSON objects. The maximum body size is 32 KB.
- Unknown fields and missing required fields are rejected.
- Dates must be real calendar dates in `YYYY-MM-DD` format (for example, `2026-02-40` is rejected).
- Path ids must match `[A-Za-z0-9][A-Za-z0-9_-]*` and are at most 80 characters.

## Errors

Errors use this shape:

```json
{ "error": { "code": "VALIDATION_FAILED", "fields": { "reason": "..." } } }
```

| Status | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Body or query failed validation, or the body was invalid JSON / too large |
| 401 | `UNAUTHORIZED` | No valid session |
| 403 | `FORBIDDEN` | Signed in with the wrong account type (patient on a hospital route, hospital on a patient route) or a non-creator hospital tries to edit/delete a visit |
| 403 | `FORBIDDEN_CONSENT` | The hospital has no consent for this patient |
| 403 | `PENDING_APPROVAL` | Signed-in hospital whose account is not approved yet |
| 404 | `NOT_FOUND` | Patient, visit, medicine, request or hospital does not exist (or belongs to someone else) |
| 409 | `CONFLICT` | Duplicate hospital code/doctor email/hospital login email, a pending approval request already exists for this patient + hospital + kind, a request was already decided, or a delete/approve/reject is blocked by existing records |
| 429 | `RATE_LIMITED` | More than 15 memory questions per minute for the same hospital+patient or patient |
| 500 | `INTERNAL_ERROR` | Unexpected server error |
| 503 | `DB_UNAVAILABLE` | Database connection or configuration failure |
| 503 | `MEMORY_UNAVAILABLE` | Forced-Geniffy memory call failed (e.g. export when `MEMORY_PROVIDER=geniffy`) |

Server errors are mapped generically. Responses never include SQL, connection strings or clinical text.

## Logging and privacy

Each API request writes one structured log line with: request id, method, route pattern, status, duration, doctor id, hospital id, patient id and error code only. Consent changes, history deletion and approval decisions also write an audit line with ids only. Request and response bodies, reasons, questions, diagnoses and memory text are never logged. Responses include an `x-request-id` header that matches the log line.

## Current storage

Routes read and write Neon PostgreSQL through the async repositories in `src/lib/repositories/` (Phase 2). Mutations persist across dev-server restarts. PostgreSQL is the exact record and `src/lib/alerts.ts` decides alerts from it.

Phase 5 adds Geniffy memory through `src/lib/memory.ts` (the only `geniffy` importer) and `src/lib/memory-sync.ts`. Memory calls run only after session and consent checks; a hospital without consent gets `403 FORBIDDEN_CONSENT` with zero Geniffy requests. A failed memory save never discards the PostgreSQL record: responses report `memoryStatus` (`Memory updating` / `Memory updated` / `Memory unavailable` / `Demo memory`) and, in `MEMORY_PROVIDER=auto`, summary/ask/profile/export fall back to the deterministic demo memory built from PostgreSQL. Geniffy errors log ids and `requestId` only, never memory or visit text. `POST /api/patients/[id]/check` and admin clinical CRUD intentionally make no Geniffy calls. Phase 5.5 extends summaries with `briefingFull()` parts (`episodes`, `lessons`, `intentions`), renders `profile(patientName)` on the hospital patient page (post-consent) and the patient portal, and adds the patient-own export route; the memory profile pages are server-rendered (no extra API routes). See [`docs/geniffy.md`](geniffy.md).
