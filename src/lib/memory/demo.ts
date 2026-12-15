import { getConfig } from "@/lib/config/load";
import type { PatientRecordSet } from "@/lib/config/types";

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

export function answerMemory(
  question: string,
  records: PatientRecordSet,
  hospitalNames: Record<string, string>
): { answer: string; source: string } {
  const hospitalName = (id: string) => hospitalNames[id] ?? id;
  const config = getConfig();
  const ask = config.memory.ask;
  const separator = ask.listSeparator;

  if (!records.visits.length && !records.allergies.length && !records.medicines.length && !records.tests.length) {
    return { answer: ask.noRecords, source: config.common.status.demoMemory };
  }

  const allergies = records.allergies
    .map((allergy) =>
      `${allergy.name} (${allergy.severity}, ${allergy.recordedAt}, ${hospitalName(allergy.hospitalId)})`
    )
    .join(separator);

  const medications = records.medicines
    .filter((medicine) => medicine.status === "active")
    .map((medicine) => `${medicine.name} ${medicine.dose} (${medicine.status})`)
    .join(separator);

  const tests = records.tests
    .map(
      (test) =>
        `${test.name} on ${test.date} at ${hospitalName(test.hospitalId)} (result: ${test.result})`
    )
    .join(separator);

  const visitLines = records.visits.map((visit) =>
    fill(ask.visitSummaryTemplate, {
      date: visit.date,
      hospital: hospitalName(visit.hospitalId),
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
