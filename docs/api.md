# API

All routes except login need a session. Patient history routes also need consent for the doctor's hospital (403 if not).

| Route | Input | Does |
|---|---|---|
| POST /api/login | email, password | start session |
| POST /api/logout | none | end session |
| GET /api/patients | none | names and ages only |
| PUT /api/patients/[id]/consent | granted | add or remove this hospital |
| GET /api/patients/[id]/visits | none | history |
| POST /api/patients/[id]/check | medicines, tests | alerts, saves nothing |
| POST /api/patients/[id]/visits | see docs/fields.md | save to PostgreSQL, then Geniffy |
| PATCH /api/medicines/[id] | status or dose | update PostgreSQL, then correct memory |
| POST /api/patients/[id]/summary | reason | records, briefing, alerts |
| POST /api/patients/[id]/memory | question | "What do you remember?" |
| DELETE /api/patients/[id]/history | none | delete records and the Geniffy space |

If Geniffy fails on save, keep the database record and say memory was not updated. On summary, show database records and say memory is unavailable. On delete, say deletion is incomplete.
