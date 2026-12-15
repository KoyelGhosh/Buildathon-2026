import { getConfig } from "@/lib/config/load";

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
