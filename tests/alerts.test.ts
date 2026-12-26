import test from "node:test";
import assert from "node:assert/strict";
import { computeAlertsCore, type AlertCoreConfig } from "../src/lib/alert-core.ts";

const config: AlertCoreConfig = {
  repeatTestWindowDays: 30,
  staleTestDays: 180,
  drugGroups: {
    penicillin: ["penicillin", "amoxicillin", "ampicillin", "augmentin"],
    nsaid: ["ibuprofen", "diclofenac", "naproxen", "aspirin"]
  },
  allergyTemplate: "ALLERGY {medicine} {allergy} {date} {hospital}",
  repeatTestTemplate: "REPEAT {test} {days} {date} {hospital} {result}",
  duplicateTherapyTemplate: "DUP {medicine} {existing} {date} {hospital}",
  staleTestTemplate: "STALE {test} {days} {date} {hospital} {result}",
  noIndicationTemplate: "NOIND {medicine} {date} {hospital}",
  allergyTitle: "allergy",
  repeatTestTitle: "repeat",
  duplicateTherapyTitle: "duplicate",
  staleTestTitle: "stale",
  noIndicationTitle: "noindication",
  unknownResult: "unknown"
};

const hospitals = { h1: "Hospital One", h2: "Hospital Two" };
const date = "2026-11-24";

test("allergy cross-reactivity fires for same drug class", () => {
  const alerts = computeAlertsCore(
    {
      date,
      medicineNames: ["Amoxicillin"],
      testNames: [],
      allergies: [
        {
          id: "a1",
          patientId: "p1",
          name: "Penicillin",
          severity: "severe",
          recordedAt: "2026-01-01",
          hospitalId: "h1"
        }
      ],
      priorTests: []
    },
    hospitals,
    config
  );
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].type, "allergy");
  assert.match(alerts[0].message, /Amoxicillin/);
});

test("repeat test fires inside window and stale test after threshold", () => {
  const prior = {
    id: "t1",
    patientId: "p1",
    visitId: "v0",
    name: "CBC",
    date: "2026-11-10",
    result: "12.1",
    hospitalId: "h1",
    status: "completed"
  };
  const repeat = computeAlertsCore(
    {
      date,
      medicineNames: [],
      testNames: ["CBC"],
      allergies: [],
      priorTests: [prior]
    },
    hospitals,
    config
  );
  assert.equal(repeat.length, 1);
  assert.equal(repeat[0].type, "repeatTest");

  const old = { ...prior, id: "t0", date: "2026-01-01" };
  const stale = computeAlertsCore(
    {
      date,
      medicineNames: [],
      testNames: ["CBC"],
      allergies: [],
      priorTests: [old]
    },
    hospitals,
    config
  );
  assert.equal(stale.length, 1);
  assert.equal(stale[0].type, "staleTest");
});

test("duplicate therapy fires against active same-class medicine", () => {
  const alerts = computeAlertsCore(
    {
      date,
      medicineNames: ["Ibuprofen"],
      testNames: [],
      allergies: [],
      priorTests: [],
      priorMedicines: [
        {
          id: "m1",
          patientId: "p1",
          visitId: "v1",
          name: "Naproxen",
          dose: "250mg",
          status: "active",
          prescribedAt: "2026-11-01",
          hospitalId: "h2"
        }
      ]
    },
    hospitals,
    config
  );
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].type, "duplicateTherapy");
  assert.match(alerts[0].message, /Naproxen/);
});

test("duplicate therapy ignores stopped medicines", () => {
  const alerts = computeAlertsCore(
    {
      date,
      medicineNames: ["Ibuprofen"],
      testNames: [],
      allergies: [],
      priorTests: [],
      priorMedicines: [
        {
          id: "m1",
          patientId: "p1",
          visitId: "v1",
          name: "Naproxen",
          dose: "250mg",
          status: "stopped",
          prescribedAt: "2026-11-01",
          hospitalId: "h2"
        }
      ]
    },
    hospitals,
    config
  );
  assert.equal(alerts.length, 0);
});

test("active medicine without indication fires when source visit has no reason or diagnosis", () => {
  const alerts = computeAlertsCore(
    {
      date,
      medicineNames: [],
      testNames: [],
      allergies: [],
      priorTests: [],
      priorMedicines: [
        {
          id: "m1",
          patientId: "p1",
          visitId: "v1",
          name: "Metformin",
          dose: "500mg",
          status: "active",
          prescribedAt: "2026-11-01",
          hospitalId: "h1"
        }
      ],
      visits: [
        {
          id: "v1",
          patientId: "p1",
          hospitalId: "h1",
          doctorId: "d1",
          date: "2026-11-01",
          reason: "",
          diagnosis: "",
          createdAt: "2026-11-01T10:00:00Z"
        }
      ]
    },
    hospitals,
    config
  );
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].type, "noIndication");
});

test("active medicine with a recorded indication does not fire", () => {
  const alerts = computeAlertsCore(
    {
      date,
      medicineNames: [],
      testNames: [],
      allergies: [],
      priorTests: [],
      priorMedicines: [
        {
          id: "m1",
          patientId: "p1",
          visitId: "v1",
          name: "Metformin",
          dose: "500mg",
          status: "active",
          prescribedAt: "2026-11-01",
          hospitalId: "h1"
        }
      ],
      visits: [
        {
          id: "v1",
          patientId: "p1",
          hospitalId: "h1",
          doctorId: "d1",
          date: "2026-11-01",
          reason: "Diabetes review",
          diagnosis: "Type 2 diabetes",
          createdAt: "2026-11-01T10:00:00Z"
        }
      ]
    },
    hospitals,
    config
  );
  assert.equal(alerts.length, 0);
});
