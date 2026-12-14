# CareThread

**A patient record that travels with the patient, so every doctor starts with the full history.**

Buildathon 2026 · Studio1 · **PS-01: Continuity of Care Across Hospitals** (Healthcare)

> Prototype for demonstration only. It uses synthetic test data and is not a medical device or a substitute for clinical judgement.

## The problem

Patients from the districts carry paper files between Kolkata hospitals such as SSKM, NRS and Medical College, as well as private hospitals. Files go missing, tests are repeated, and allergies and failed treatments are missed in short consultations.

This affects patients with long-term conditions, their families and OPD doctors.

## Our solution

CareThread records every visit and turns the history into a summary the next doctor can read in under 30 seconds.

| Today | With CareThread |
|---|---|
| History lives in loose paper | History follows the patient |
| Allergies depend on recall | Clashing prescriptions are flagged |
| Tests get repeated | Recent tests are highlighted |

## Features

- [ ] One memory space per patient, with recorded consent
- [ ] Visit capture by text, voice or prescription photo
- [ ] 30-second visit summary, tailored to the reason for the visit
- [ ] Alerts for allergy clashes and recently repeated tests
- [ ] Correction of stopped medicines and changed doses
- [ ] "What do you remember?" view
- [ ] "Forget me" to delete a patient's history
- [ ] Stretch: extraction from handwritten prescriptions and lab reports

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) |
| Language | TypeScript |
| Server logic | Route handlers |
| Database | PostgreSQL (exact records: patients, consent, visits, medicines, allergies, tests) |
| Memory layer | [Geniffy](https://docs.geniffy.com) (`geniffy` npm package) |

## How it works

```
Visit (text / voice / photo)
        │
        ▼
Next.js route handler ──► PostgreSQL (exact records, safety checks)
        │
        └───────────────► Geniffy (one space per patient)
                                   │
Reason for next visit ──► briefing()
                                   │
                                   ▼
                    Doctor summary + safety alerts
```

The demo follows four steps:

1. **Save:** Hospital A records an allergy and a blood test.
2. **Return:** Weeks later, the patient visits Hospital B in a new session.
3. **Retrieve:** The summary shows both records.
4. **Continue:** A clashing prescription is flagged before the doctor proceeds.

## Where Geniffy is used

All memory code lives in [`lib/memory.ts`](lib/memory.ts). The rest of the app calls only its functions.

| Function | Geniffy call | Purpose |
|---|---|---|
| `spaceFor` | `client.space()` | Isolate each patient's history |
| `remember` | `memories.add()` | Save diagnosis, medicines, allergies, tests, date and hospital |
| `recall` | `briefing({ cue })` | Retrieve history for the reason of the visit |
| `correct` | `memories.correct()` | Update a stopped medicine or changed dose |
| `forget` | `client.forgetSpace()` | Erase a patient's history |

The "What do you remember?" view uses `context()`.

## Getting started

**Prerequisites:** Node.js (a version supported by your Next.js release), a PostgreSQL database and a [Geniffy API key](https://geniffy.com/app/keys).

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
npm install
cp .env.example .env.local   # then fill in the values
npm run db:push              # create the tables
npm run seed                 # fictional hospitals, doctors and patients
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string, used on the server only |
| `GENIFFY_API_KEY` | Geniffy API key, used on the server only |
| `SESSION_SECRET` | Signs the doctor's login session |

## Privacy and safety

- The API key stays on the server and is never committed.
- The doctor's identity and hospital come from the login session. Consent is checked before any patient record or memory is read.
- A patient's consent is required before any record is saved.
- Patients can delete their history at any time, from both PostgreSQL and Geniffy.
- Only synthetic or consented test data is used.
- Text saved to Geniffy is processed by third-party AI models ([details](https://geniffy.com/security)). Voice dictation uses the browser's speech service, which may send audio to its provider.
- Alerts support the doctor's decision and do not replace it. The absence of an alert does not mean a prescription is safe.
