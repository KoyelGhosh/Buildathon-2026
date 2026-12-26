import { getConfig } from "@/lib/config/load";
import type { Allergy, DiagnosticTest, Medicine, Visit } from "@/lib/config/types";

export type FactInput = {
  date: string;
  hospitalName: string;
  reason: string;
  diagnosis: string;
  allergy: string;
  medicineName: string;
  medicineDose: string;
  medicineStatus: string;
  testName: string;
  testResult?: string;
};

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

export function buildFactLines(input: FactInput): string[] {
  const config = getConfig();
  const facts = config.memory.facts;
  const lines: string[] = [];

  if (input.reason || input.diagnosis) {
    lines.push(
      fill(facts.visitTemplate, {
        date: input.date,
        hospital: input.hospitalName,
        reason: input.reason,
        diagnosis: input.diagnosis
      })
    );
  }

  if (input.allergy.trim()) {
    lines.push(
      fill(facts.allergyTemplate, {
        date: input.date,
        hospital: input.hospitalName,
        name: input.allergy.trim()
      })
    );
  }

  if (input.medicineName.trim()) {
    lines.push(
      fill(facts.medicineTemplate, {
        date: input.date,
        hospital: input.hospitalName,
        name: input.medicineName.trim(),
        dose: input.medicineDose.trim(),
        status: input.medicineStatus
      })
    );
  }

  if (input.testName.trim()) {
    lines.push(
      input.testResult?.trim()
        ? fill(facts.testResultTemplate, {
            date: input.date,
            hospital: input.hospitalName,
            name: input.testName.trim(),
            status: config.common.status.ordered,
            result: input.testResult.trim()
          })
        : fill(facts.testTemplate, {
            date: input.date,
            hospital: input.hospitalName,
            name: input.testName.trim()
          })
    );
  }

  return lines;
}

export type VisitFactsInput = {
  visit: Visit;
  medicines: Medicine[];
  allergies: Allergy[];
  tests: DiagnosticTest[];
};

/** All fact lines for one visit source saved to patient memory. */
export function buildVisitFactLines(input: VisitFactsInput): string[] {
  const config = getConfig();
  const facts = config.memory.facts;
  const { visit } = input;
  const hospitalName = visit.hospitalName.trim() || "unknown hospital";
  const lines: string[] = [];

  if (visit.reason || visit.diagnosis) {
    lines.push(
      fill(facts.visitTemplate, {
        date: visit.date,
        hospital: hospitalName,
        reason: visit.reason,
        diagnosis: visit.diagnosis
      })
    );
  }

  for (const allergy of input.allergies) {
    lines.push(
      fill(facts.allergyTemplate, {
        date: allergy.recordedAt || visit.date,
        hospital: hospitalName,
        name: allergy.name
      })
    );
  }

  for (const medicine of input.medicines) {
    lines.push(
      fill(facts.medicineTemplate, {
        date: medicine.prescribedAt || visit.date,
        hospital: hospitalName,
        name: medicine.name,
        dose: medicine.dose,
        status: medicine.status
      })
    );
  }

  for (const test of input.tests) {
    const result = test.result.trim();
    const date = test.date || visit.date;
    if (result && result !== config.common.status.ordered) {
      lines.push(
        fill(facts.testResultTemplate, {
          date,
          hospital: hospitalName,
          name: test.name,
          status: test.status || "completed",
          result
        })
      );
    } else {
      lines.push(
        fill(facts.testTemplate, {
          date,
          hospital: hospitalName,
          name: test.name
        })
      );
    }
  }

  return lines;
}
