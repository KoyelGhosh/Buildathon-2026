# API

All routes except the Auth.js endpoints require a session. Clinical history routes also require consent for the signed-in doctor's hospital.

Authentication uses Auth.js:

| Route | Does |
|---|---|
| `GET/POST /api/auth/[...nextauth]` | Auth.js sign-in, callback and session endpoints |

## Session and patient routes

| Route | Input | Does |
|---|---|---|
| `GET /api/me` | none | Signed-in doctor and hospital |
| `GET /api/patients` | `limit`, `offset` query params | Patient list with name, age, sex, summary and consent flag |
| `GET /api/patients/[id]` | none | Patient, consent flag and records; `records` is `null` without consent |
| `PUT /api/patients/[id]/consent` | `{ "granted": boolean }` | Add or remove consent for the doctor's hospital |
| `GET /api/patients/[id]/visits` | `limit`, `offset` query params | Visit history; requires consent |
| `POST /api/patients/[id]/visits` | see `docs/fields.md` | Save a visit; requires consent |
| `POST /api/patients/[id]/check` | date, medicine, allergy, test | Live alerts and fact preview; saves nothing; requires consent |
| `POST /api/patients/[id]/summary` | `{ "reason": string }` | Records, alerts and 30-second briefing; requires consent |
| `POST /api/patients/[id]/memory` | `{ "question": string }` | "What do you remember?" answer; requires consent |
| `DELETE /api/patients/[id]/history` | none | Delete the patient's records; requires consent |
| `PATCH /api/medicines/[id]` | `{ "status"?: "active" \| "stopped", "dose"?: string }` | Stop a medicine or change a dose; requires consent |
| `POST /api/admin/hospitals/[id]/approve` | `{ "name": string }` | Approve a pending hospital under the given display name; admin session required (`401` unauthenticated, `403 FORBIDDEN` for non-admin doctors) |
| `POST /api/admin/hospitals/[id]/reject` | none | Reject a pending hospital: deletes the hospital and its doctors; `409` if approved or visits exist; admin session required |
| `GET /api/admin/hospitals` | none | List all hospitals; admin session required. There is no create endpoint — hospitals self-register as pending on their first doctor's Google sign-in |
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

## Phase 4 planned routes (not yet implemented — spec in `PHASES.md` ## Phase 4)

| Route | Input | Does |
|---|---|---|
| `POST /api/auth/register-hospital` | `{ "name", "email", "password" }` | Register a hospital (pending approval); password stored scrypt-hashed |
| `GET/PATCH /api/patient/me` | patch: `{ "name"?, "age"?, "sex"?, "summary"? }` | Own patient profile; patient session only, own row only |
| `GET /api/patient/requests` | none | Pending approval requests for the signed-in patient |
| `POST /api/patient/requests/[id]/decide` | `{ "decision": "approve" \| "reject" }` | Approve (grants consent / executes the visit payload) or reject a request |
| `GET /api/patient/consents` | none | Hospitals the patient has consented to |
| `DELETE /api/patient/consents/[hospitalId]` | none | Revoke consent for one hospital, effective immediately |
| `POST /api/patients/[id]/consent-requests` | none | Hospital requests patient consent (`409` if already granted or pending) |
| `GET /api/hospital/requests` | none | Requests sent by the signed-in hospital and their statuses |
| `POST /api/hospital/doctors` | `{ "name", "department"? }` | Quick-add a doctor directory row under the session hospital |
| `PATCH/DELETE /api/visits/[id]` | patch: visit fields | Edit/delete a visit; creator hospital only (`403` otherwise) |

Changed in Phase 4: `POST /api/patients/[id]/visits` creates a pending `record` approval request (`201 {requestId, status}`) instead of inserting the visit; `PATCH /api/medicines/[id]` requires the parent visit's hospital; hospital login is `POST /api/auth/callback/hospital` (email + password, Auth.js Credentials).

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
| 403 | `FORBIDDEN_CONSENT` | The doctor's hospital has no consent for this patient |
| 403 | `PENDING_APPROVAL` | Signed-in doctor whose hospital is not approved yet |
| 404 | `NOT_FOUND` | Patient or medicine does not exist |
| 409 | `CONFLICT` | Duplicate hospital code/doctor email, or a delete/approve/reject blocked by existing records (admin routes) |
| 500 | `INTERNAL_ERROR` | Unexpected server error |
| 503 | `DB_UNAVAILABLE` | Database connection or configuration failure |

Server errors are mapped generically. Responses never include SQL, connection strings or clinical text.

## Logging and privacy

Each API request writes one structured log line with: request id, method, route pattern, status, duration, doctor id, hospital id and error code only. Consent changes and history deletion also write an audit line with ids only. Request and response bodies, reasons, questions, diagnoses and memory text are never logged. Responses include an `x-request-id` header that matches the log line.

## Current storage

Routes read and write Neon PostgreSQL through the async repositories in `src/lib/repositories/` (Phase 2). Mutations persist across dev-server restarts. No Geniffy calls happen yet; the deterministic demo memory still answers "What do you remember?" from the database records.

When Geniffy is connected in Phase 5, a failed memory save must not discard the database record. The API should report that memory was not updated, and summary reads should fall back to database records.
