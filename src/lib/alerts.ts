import { getConfig } from "@/lib/config/load";
import type { Alert, Allergy, DiagnosticTest } from "@/lib/config/types";

export type AlertInput = {
  date: string;
  medicineNames: string[];
  testNames: string[];
  allergies: (Allergy & { hospitalName?: string })[];
  priorTests: (DiagnosticTest & { hospitalName?: string })[];
};

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function daysBetween(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return Number.POSITIVE_INFINITY;
  return Math.round((end - start) / 86_400_000);
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? String(values[key]) : match
  );
}

function hospitalLabel(name: string | undefined): string {
  return name?.trim() || "unknown hospital";
}

export function computeAlerts(input: AlertInput): Alert[] {
  const config = getConfig();
  const drugGroups = config.alerts.drugGroups as Record<string, string[]>;
  const alerts: Alert[] = [];
  const seen = new Set<string>();

  for (const rawName of input.medicineNames) {
    const medicine = normalize(rawName);
    if (!medicine) continue;
    for (const allergy of input.allergies) {
      const allergyName = normalize(allergy.name);
      const groupKey = Object.keys(drugGroups).find((key) => {
        const members = drugGroups[key].map(normalize);
        return normalize(key) === allergyName || members.includes(allergyName);
      });
      const members = groupKey ? drugGroups[groupKey].map(normalize) : [allergyName];
      if (!members.includes(medicine) && medicine !== allergyName) continue;
      const key = `allergy:${medicine}:${allergy.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      alerts.push({
        type: "allergy",
        severity: "danger",
        title: config.alerts.allergyTitle,
        message: fill(config.alerts.allergyTemplate, {
          medicine: rawName,
          allergy: allergy.name,
          date: allergy.recordedAt,
          hospital: hospitalLabel(allergy.hospitalName)
        })
      });
    }
  }

  for (const rawName of input.testNames) {
    const test = normalize(rawName);
    if (!test) continue;
    const prior = input.priorTests
      .filter((item) => normalize(item.name) === test && item.date < input.date)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!prior) continue;
    const days = daysBetween(prior.date, input.date);
    if (days < 0 || days > config.alerts.repeatTestWindowDays) continue;
    const key = `repeat:${test}:${prior.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    alerts.push({
      type: "repeatTest",
      severity: "warning",
      title: config.alerts.repeatTestTitle,
      message: fill(config.alerts.repeatTestTemplate, {
        test: prior.name,
        days,
        date: prior.date,
        hospital: hospitalLabel(prior.hospitalName),
        result: prior.result || config.alerts.unknownResult
      })
    });
  }

  return alerts;
}
