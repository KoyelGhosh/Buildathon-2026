import { getConfig } from "@/lib/config/load";
import type {
  BriefingLine,
  Medicine,
  PatientRecordSet,
  SummaryResult
} from "@/lib/config/types";
import { computeAlerts } from "@/lib/alerts";

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

function joinLines(lines: string[], empty: string, separator: string): string {
  return lines.length ? lines.join(separator) : empty;
}

function activeMedicines(records: PatientRecordSet): Medicine[] {
  return records.medicines.filter((medicine) => medicine.status === "active");
}

export function buildSummary(
  records: PatientRecordSet,
  reason: string,
  hospitalNames: Record<string, string>
): SummaryResult {
  const config = getConfig();
  const memory = config.memory.briefing;
  const latestVisit = records.visits[0] ?? null;
  const episodeLimit = memory.recentLimit;

  const allergyLines = records.allergies.map((allergy) =>
    fill(memory.allergyTemplate, {
      name: allergy.name,
      date: allergy.recordedAt,
      hospital: hospitalNames[allergy.hospitalId] ?? allergy.hospitalId
    })
  );

  const episodeLines = records.visits.slice(0, episodeLimit).map((visit) =>
    fill(memory.episodeTemplate, {
      date: visit.date,
      hospital: hospitalNames[visit.hospitalId] ?? visit.hospitalId,
      reason: visit.reason,
      diagnosis: visit.diagnosis
    })
  );

  const medicationLines = activeMedicines(records).map((medicine) =>
    fill(memory.medicationTemplate, {
      name: medicine.name,
      dose: medicine.dose,
      status: config.common.status.active
    })
  );

  const diagnosticLines = records.tests.slice(0, episodeLimit).map((test) =>
    fill(memory.diagnosticTemplate, {
      name: test.name,
      date: test.date,
      hospital: hospitalNames[test.hospitalId] ?? test.hospitalId,
      result: test.result
    })
  );

  const briefing: BriefingLine[] = [
    { label: memory.allergiesLabel, text: joinLines(allergyLines, memory.noAllergies, " ") },
    { label: memory.episodeLabel, text: joinLines(episodeLines, memory.noEpisodes, " ") },
    { label: memory.medicationsLabel, text: joinLines(medicationLines, memory.noMedications, " ") },
    { label: memory.diagnosticsLabel, text: joinLines(diagnosticLines, memory.noDiagnostics, " ") }
  ];

  const latestMedicines = latestVisit
    ? records.medicines.filter((medicine) => medicine.visitId === latestVisit.id)
    : [];
  const latestTests = latestVisit
    ? records.tests.filter((test) => test.visitId === latestVisit.id)
    : [];
  const priorTests = latestVisit
    ? records.tests.filter(
        (test) => test.visitId !== latestVisit.id && test.date < latestVisit.date
      )
    : [];

  const alerts = latestVisit
    ? computeAlerts({
        date: latestVisit.date,
        medicineNames: latestMedicines.map((medicine) => medicine.name),
        testNames: latestTests.map((test) => test.name),
        allergies: records.allergies.filter(
          (allergy) => allergy.recordedAt <= latestVisit.date
        ),
        priorTests
      }, hospitalNames)
    : [];

  const words = briefing.reduce((count, line) => count + line.text.split(/\s+/).length, 0);
  const readSeconds = Math.max(
    memory.minimumReadSeconds,
    Math.round(words * memory.readSecondsPerWord)
  );

  return {
    cue: reason,
    briefing,
    alerts,
    readSeconds,
    source: config.common.status.demoMemory
  };
}
