import { getConfig } from "@/lib/config/load";
import type {
  MemoryProfile,
  MemoryProfileItem,
  PatientRecordSet
} from "@/lib/config/types";
import {
  hospitalForDate,
  hospitalForTest,
  hospitalLabel
} from "@/lib/hospital";

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

export function answerMemory(
  question: string,
  records: PatientRecordSet
): { answer: string; source: string } {
  const hospitalForAllergy = (date: string) =>
    hospitalLabel(hospitalForDate(records.visits, date));
  const hospitalForTestVisit = (visitId: string, date: string) => {
    const visit = records.visits.find((item) => item.id === visitId);
    return hospitalLabel(
      visit?.hospitalName?.trim() ||
        hospitalForDate(records.visits, date)
    );
  };
  const config = getConfig();
  const ask = config.memory.ask;
  const separator = ask.listSeparator;

  if (!records.visits.length && !records.allergies.length && !records.medicines.length && !records.tests.length) {
    return { answer: ask.noRecords, source: config.common.status.demoMemory };
  }

  const allergies = records.allergies
    .map((allergy) =>
      `${allergy.name} (${allergy.severity}, ${allergy.recordedAt}, ${hospitalForAllergy(allergy.recordedAt)})`
    )
    .join(separator);

  const medications = records.medicines
    .filter((medicine) => medicine.status === "active")
    .map((medicine) => `${medicine.name} ${medicine.dose} (${medicine.status})`)
    .join(separator);

  const tests = records.tests
    .map(
      (test) =>
        `${test.name} on ${test.date} at ${hospitalForTestVisit(test.visitId, test.date)} (result: ${test.result})`
    )
    .join(separator);

  const visitLines = records.visits.map((visit) =>
    fill(ask.visitSummaryTemplate, {
      date: visit.date,
      hospital: hospitalLabel(visit.hospitalName),
      reason: visit.reason,
      diagnosis: visit.diagnosis
    })
  );
  const visits = visitLines.join(separator);
  const lastVisit = visitLines[0] ?? "";
  const needle = question.trim().toLowerCase();

  const values: Record<string, string | number> = {
    allergies: allergies || ask.noRecords,
    medications: medications || ask.noRecords,
    tests: tests || ask.noRecords,
    visits: visits || ask.noRecords,
    lastVisit,
    visitCount: records.visits.length
  };

  const intent = ask.intents.find((item) =>
    item.keywords.some((keyword) => needle.includes(keyword.toLowerCase()))
  );

  if (!intent) {
    return {
      answer: fill(ask.fallback, values),
      source: config.common.status.demoMemory
    };
  }

  const emptyValue =
    intent.id === "allergy"
      ? allergies
      : intent.id === "treatment"
        ? medications
        : intent.id === "test"
          ? tests
          : visits;

  return {
    answer: emptyValue ? fill(intent.template, values) : intent.empty,
    source: config.common.status.demoMemory
  };
}

export function buildDemoProfile(records: PatientRecordSet): MemoryProfile {
  const config = getConfig();
  const profileCopy = config.memory.profile;
  const limit = config.memory.briefing.recentLimit;
  const hospitalForAllergy = (date: string) =>
    hospitalLabel(hospitalForDate(records.visits, date));

  const lasting: MemoryProfileItem[] = [
    ...records.allergies.map((allergy) => ({
      text: fill(profileCopy.allergyTemplate, {
        name: allergy.name,
        severity: allergy.severity,
        date: allergy.recordedAt,
        hospital: hospitalForAllergy(allergy.recordedAt)
      }),
      since: allergy.recordedAt
    })),
    ...records.visits.slice(0, limit).map((visit) => ({
      text: fill(profileCopy.diagnosisTemplate, {
        diagnosis: visit.diagnosis,
        date: visit.date,
        hospital: hospitalLabel(visit.hospitalName)
      }),
      since: visit.date
    })),
    ...records.tests.slice(0, limit).map((test) => ({
      text: fill(profileCopy.testTemplate, {
        name: test.name,
        date: test.date,
        hospital: hospitalLabel(hospitalForTest(records.visits, test)),
        result: test.result
      }),
      since: test.date
    }))
  ];

  const current: MemoryProfileItem[] = [
    ...records.visits.slice(0, 1).map((visit) => ({
      text: fill(profileCopy.visitTemplate, {
        date: visit.date,
        hospital: hospitalLabel(visit.hospitalName),
        reason: visit.reason
      }),
      since: visit.date
    })),
    ...records.medicines
      .filter((medicine) => medicine.status === "active")
      .map((medicine) => ({
        text: fill(profileCopy.medicationTemplate, {
          name: medicine.name,
          dose: medicine.dose
        }),
        since: medicine.prescribedAt
      }))
  ];

  const drugGroups = config.alerts.drugGroups as Record<string, string[]>;
  const clashes: MemoryProfileItem[] = [];
  const seen = new Set<string>();
  for (const medicine of records.medicines.filter((item) => item.status === "active")) {
    const medicineName = medicine.name.trim().toLowerCase();
    for (const allergy of records.allergies) {
      const allergyName = allergy.name.trim().toLowerCase();
      const groupKey = Object.keys(drugGroups).find((key) => {
        const members = drugGroups[key].map((item) => item.trim().toLowerCase());
        return key.trim().toLowerCase() === allergyName || members.includes(allergyName);
      });
      const members = groupKey
        ? drugGroups[groupKey].map((item) => item.trim().toLowerCase())
        : [allergyName];
      if (!members.includes(medicineName) && medicineName !== allergyName) continue;
      const key = `${medicineName}:${allergy.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      clashes.push({
        text: fill(config.alerts.allergyTemplate, {
          medicine: medicine.name,
          allergy: allergy.name,
          date: allergy.recordedAt,
          hospital: hospitalForAllergy(allergy.recordedAt)
        }),
        since: allergy.recordedAt,
        clash: true
      });
    }
  }

  return {
    provider: "demo",
    lasting,
    current,
    clashes,
    memoryCount:
      records.visits.length +
      records.medicines.length +
      records.allergies.length +
      records.tests.length
  };
}

export function buildDemoExport(
  patientId: string,
  patientName: string,
  records: PatientRecordSet
): Record<string, unknown> {
  return {
    provider: "demo",
    exported_at: new Date().toISOString(),
    stored_in: "postgresql",
    patient: { id: patientId, name: patientName },
    visits: records.visits,
    medicines: records.medicines,
    allergies: records.allergies,
    tests: records.tests
  };
}
