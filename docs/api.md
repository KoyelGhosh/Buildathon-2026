# API

All routes except the Auth.js endpoints and doctor self-registration require a session. There are two account types plus the dev-only admin session:

- **Patients** (email + password from `patients.password_hash`, or Google sign-in): own row only. Patient routes ignore any client-supplied patient id and always use the session email; a patient can never read or write another patient's data.
- **Doctors** (email + password, admin-approved): read-only viewers. Doctor routes only show patients whose consent is currently granted to that doctor in `consents`; a missing consent returns `403 FORBIDDEN_CONSENT` before any patient read.
- **Admin** (dev-only): acts through its impersonated doctor. Admin clinical routes re-check patient consent for that doctor; admin sign-in/dashboard stay dev-only.

Hospital is no longer an entity or login. It exists only as the free-text `hospitalName` field on a patient-entered visit.

Authentication uses Auth.js:

| Route | Does |
|---|---|
| `GET/POST /api/auth/[...nextauth]` | Auth.js sign-in, callback and session endpoints (`patient` Credentials = patient email+password, Google = patient, `doctor` Credentials = approved doctor, dev-only `admin`) |
| `POST /api/auth/register-doctor` | Public doctor self-registration (`name`, `email`, `department`, `password`); account starts unapproved (`approved=false`, lands on `/pending`); password stored scrypt-hashed; `409` on duplicate email |

## Doctor routes (doctor session; patient sessions get `403 FORBIDDEN`)

| Route | Input | Does |
|---|---|---|
| `GET /api/me` | none | Signed-in principal: `{ role, patient }`, `{ role, doctor }`, or `{ role: "admin", admin, doctor }` |
| `GET /api/patients` | `limit`, `offset` query params | Patients currently consented to the signed-in doctor (name, age, sex, summary, space, consent flag) |
| `GET /api/patients/[id]` | none | Patient and records; requires granted consent (`403 FORBIDDEN_CONSENT` otherwise) |
| `GET /api/patients/[id]/visits` | `limit`, `offset` query params | Visit history; requires granted consent |

Doctors have no write routes. Patients enter and edit all clinical data themselves.

## Patient routes (patient session; all other roles get `403 FORBIDDEN`)

| Route | Input | Does |
|---|---|---|
| `GET /api/patient/me` | none | The signed-in patient's own row |
| `PATCH /api/patient/me` | `{ "name"?, "age"?, "sex"?, "summary"? }` | Edit the signed-in patient's own profile; email is read-only |
| `GET /api/patient/doctors` | none | Approved doctors directory for the patient's consent picker |
| `GET /api/patient/consents` | none | All doctor consent rows for the signed-in patient (`patientId`, `doctorId`, `granted`) |
| `PUT /api/patient/consents/[doctorId]` | `{ "granted": boolean }` | Grant or revoke a doctor's access, effective immediately; audited |
| `DELETE /api/patient/consents/[doctorId]` | none | Revoke a doctor's consent |
| `POST /api/patient/check` | date, doctorId, hospitalName, reason, diagnosis, medicine, allergies, test | Live deterministic alerts and fact preview for the patient's own draft visit; saves nothing; makes no Geniffy call |
| `GET /api/patient/visits` | `limit`, `offset` query params | Own visit history (paginated, newest first) |
| `POST /api/patient/visits` | `{ doctorId, hospitalName, date, reason, diagnosis, medicine?, allergies?, test? }` | Insert the visit directly into PostgreSQL (`doctorId` must be an approved doctor), then save one `visit-<id>` source to the patient's Geniffy space; returns `201 { visit, medicine, allergies, test, memoryStatus? }` |
| `PATCH /api/patient/visits/[id]` | any of `doctorId`, `hospitalName`, `date`, `reason`, `diagnosis` | Edit an own visit and re-add its Geniffy source under the same `visit-<id>` externalId; returns the visit plus `memoryStatus` |
| `DELETE /api/patient/visits/[id]` | none | Delete an own visit (medicines/tests cascade) and its Geniffy source; returns `{ deleted, memoryStatus }` |
| `PATCH /api/patient/medicines/[id]` | `{ "status"?: "active" \| "stopped", "dose"?: string }` | Stop/reactivate an own medicine or change its dose and re-add the parent visit's Geniffy source; returns `{ id, memoryStatus }` |
| `DELETE /api/patient/medicines/[id]` | none | Delete an own medicine and re-add the parent visit's Geniffy source |
| `POST /api/patient/allergies` | `{ "name", "severity"?, "recordedAt" }` | Add an own allergy |
| `DELETE /api/patient/allergies/[id]` | none | Delete an own allergy |
| `POST /api/patient/tests` | `{ "visitId", "name", "date", "result"?, "status"? }` | Add an own test attached to one of the patient's visits (`400` if the visit belongs to another patient) |
| `PATCH /api/patient/tests/[id]` | test fields | Edit an own test |
| `DELETE /api/patient/tests/[id]` | none | Delete an own test |
| `POST /api/patient/summary` | `{ "reason": string }` | 30-second summary built from the patient's own records, plus the `memory` block (`{ provider, text, episodes, lessons, intentions }` from Geniffy `briefingFull({ cue })`, or demo fallback) |
| `POST /api/patient/memory` | `{ "question": string }` | Geniffy `ask()` answer with citations for the patient's own memory space, or demo fallback |
| `POST /api/patient/memory/intention` | `{ "id": number, "status": "done" \| "dropped" }` | Mark an own follow-up intention done/dropped in Geniffy (`503 MEMORY_UNAVAILABLE` when it fails) |
| `GET /api/patient/memory/export` | none | Own memory download as a JSON attachment (`mycuresync-memory-<id>.json`): Geniffy `export()` for the signed-in patient's space, or the demo PostgreSQL export; no patient id parameter; `503 MEMORY_UNAVAILABLE` when forced Geniffy fails |
| `DELETE /api/patient/history` | none | "Forget me": delete the patient's PostgreSQL history and erase the Geniffy space; returns `{ deleted, memoryErased, memoryStatus }`; audited |

## Development-only routes

| Route | Input | Does |
|---|---|---|
| `POST /api/memory/sync` | none | Backfill every PostgreSQL visit into its patient's Geniffy space under `visit-<id>`; returns `{ provider, patients, visits, saved, unavailable }`. Used by `npm run memory:sync`; returns `403 FORBIDDEN` in production builds |

## Admin routes (dev-only admin session)

Admin sign-in and the dashboard remain dev-only. Clinical admin routes act through the impersonated doctor and re-check that doctor's patient consent.

| Route | Input | Does |
|---|---|---|
| `GET/POST /api/admin/doctors` | create: `{ "name", "email", "department", "role"?, "password", "approved"? }` | List all doctors / create one (`409` on duplicate email); admin session required |
| `PATCH/DELETE /api/admin/doctors/[id]` | patch: `{ "name"?, "email"?, "department"?, "role"?, "password"?, "approved"? }` | Edit a doctor or approve/revoke (`409` duplicate email) / delete one (`409` if the doctor has visits or is the admin session's own doctor); admin session required |
| `POST /api/admin/doctors/[id]/approve` | none | Approve a pending doctor; admin session required |
| `POST /api/admin/doctors/[id]/reject` | none | Reject a pending doctor (deletes the row); `409` if approved or has visits; admin session required |
| `GET/POST /api/admin/patients` | create: `{ "name", "age", "sex", "summary"?, "createdAt"? }` | List all patients (directory data) / create one; admin session required |
| `PATCH/DELETE /api/admin/patients/[id]` | patch: patient fields | Edit a patient / delete one with all history (FK cascade); admin session required |
| `PUT /api/admin/consents` | `{ "patientId", "doctorId", "granted" }` | Grant or revoke consent for any patient/doctor pair (audited); admin session required |
| `GET /api/admin/patients/[id]/clinical` | none | Visits, medicines, allergies and tests for one patient; admin session + patient consent for the admin's doctor required (`403 FORBIDDEN_CONSENT`) |
| `POST /api/admin/patients/[id]/allergies` | `{ "name", "severity"?, "recordedAt" }` | Add an allergy; admin session + consent required |
| `POST /api/admin/patients/[id]/tests` | `{ "visitId", "name", "date", "result"?, "status"? }` | Add a test attached to one of the patient's visits (`400` if the visit belongs to another patient); admin session + consent required |
| `PATCH/DELETE /api/admin/tests/[id]` | patch: test fields | Edit or delete a test; admin session + consent required |
| `DELETE /api/admin/visits/[id]` | none | Delete a visit (its medicines/tests cascade); admin session + consent required |
| `PATCH/DELETE /api/admin/medicines/[id]` | patch: `{ "dose"?, "status"? }` | Edit or delete a medicine; admin session + consent required |
| `DELETE /api/admin/allergies/[id]` | none | Delete an allergy; admin session + consent required |

## Pagination

`GET /api/patients`, `GET /api/patients/[id]/visits` and `GET /api/patient/visits` accept `limit` and `offset` query params:

- `limit`: integer from 1 to 100, default 50.
- `offset`: integer from 0 up, default 0.

Responses return a `pagination` object:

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
| 403 | `FORBIDDEN` | Signed in with the wrong account type (patient on a doctor route, doctor on a patient route) or a non-admin on an admin route |
| 403 | `FORBIDDEN_CONSENT` | The doctor has no current patient consent |
| 403 | `PENDING_APPROVAL` | Signed-in doctor whose account is not approved yet |
| 404 | `NOT_FOUND` | Patient, visit, medicine, allergy, test, doctor or consent target does not exist (or belongs to someone else) |
| 409 | `CONFLICT` | Duplicate doctor email, or a delete/approve/reject is blocked by existing records |
| 429 | `RATE_LIMITED` | More than 15 memory questions per minute for the same patient |
| 500 | `INTERNAL_ERROR` | Unexpected server error |
| 503 | `DB_UNAVAILABLE` | Database connection or configuration failure |
| 503 | `MEMORY_UNAVAILABLE` | Forced-Geniffy memory call failed (e.g. export or intention update when `MEMORY_PROVIDER=geniffy`) |

Server errors are mapped generically. Responses never include SQL, connection strings or clinical text.

## Logging and privacy

Each API request writes one structured log line with: request id, method, route pattern, status, duration, doctor id, patient id and error code only. Consent changes and history deletion also write an audit line with ids only. Request and response bodies, reasons, questions, diagnoses and memory text are never logged. Responses include an `x-request-id` header that matches the log line.

## Current storage

Routes read and write Neon PostgreSQL through the async repositories in `src/lib/repositories/` (Phase 2). Mutations persist across dev-server restarts. PostgreSQL is the exact record and `src/lib/alerts.ts` decides alerts from it.

Phase 5 adds Geniffy memory through `src/lib/memory.ts` (the only `geniffy` importer) and `src/lib/memory-sync.ts`. Memory calls run only after session and consent checks; a doctor without consent gets `403 FORBIDDEN_CONSENT` with zero Geniffy requests. A failed memory save never discards the PostgreSQL record: responses report `memoryStatus` (`Memory updating` / `Memory updated` / `Memory unavailable` / `Demo memory`) and, in `MEMORY_PROVIDER=auto`, summary/ask/profile/export fall back to the deterministic demo memory built from PostgreSQL. Geniffy errors log ids and `requestId` only, never memory or visit text. `POST /api/patient/check` and admin clinical CRUD intentionally make no Geniffy calls. The memory profile pages are server-rendered (no extra API routes). See [`docs/geniffy.md`](geniffy.md).
