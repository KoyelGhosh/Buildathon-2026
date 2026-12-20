---
name: mycuresync-memory
description: Use when writing or changing any MyCureSync code that saves, recalls, corrects, shows or deletes patient memory with Geniffy.
---

# MyCureSync memory

Read `docs/geniffy.md`, then check signatures at https://docs.geniffy.com.

## Checklist
1. Code is in `lib/memory.ts`, the only file that imports `geniffy`.
2. `patientId` comes from a record loaded after login and consent checks.
3. Calls go through `client.space("patient_" + patientId)`; only `forgetSpace` is on the client.
4. Only what the doctor saved goes into memory.
5. Errors log the request id only, and the page still shows database records.
6. Run the memory test: add, `sources.wait`, briefing finds it, erase the space.
