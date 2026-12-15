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
| `GET /api/patients` | none | Patient list with name, age, sex, summary and consent flag |
| `GET /api/patients/[id]` | none | Patient, consent flag and records; `records` is `null` without consent |
| `PUT /api/patients/[id]/consent` | `{ "granted": boolean }` | Add or remove consent for the doctor's hospital |
| `GET /api/patients/[id]/visits` | none | Visit history; requires consent |
| `POST /api/patients/[id]/visits` | see `docs/fields.md` | Save a visit; requires consent |
| `POST /api/patients/[id]/check` | date, medicine, allergy, test | Live alerts and fact preview; saves nothing |
| `POST /api/patients/[id]/summary` | `{ "reason": string }` | Records, alerts and 30-second briefing |
| `POST /api/patients/[id]/memory` | `{ "question": string }` | "What do you remember?" answer |
| `DELETE /api/patients/[id]/history` | none | Delete the patient's records; requires consent |
| `PATCH /api/medicines/[id]` | `{ "status"?: "active" \| "stopped", "dose"?: string }` | Stop a medicine or change a dose; requires consent |

## Errors

Errors use this shape:

```json
{ "error": { "code": "VALIDATION_FAILED", "fields": { "reason": "..." } } }
```

| Status | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Body or query failed zod validation |
| 401 | `UNAUTHORIZED` | No valid session |
| 403 | `FORBIDDEN_CONSENT` | The doctor's hospital has no consent for this patient |
| 404 | `NOT_FOUND` | Patient or medicine does not exist |

## Current storage

Routes read and write Neon PostgreSQL through the async repositories in `src/lib/repositories/` (Phase 2). Mutations persist across dev-server restarts. No Geniffy calls happen yet; the deterministic demo memory still answers "What do you remember?" from the database records.

When Geniffy is connected in Phase 5, a failed memory save must not discard the database record. The API should report that memory was not updated, and summary reads should fall back to database records.
