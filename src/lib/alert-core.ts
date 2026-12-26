import type {
  Alert,
  Allergy,
  DiagnosticTest,
  Medicine,
  Visit
} from "./config/types";

export type AlertCoreConfig = {
  repeatTestWindowDays: number;
  staleTestDays: number;
  drugGroups: Record<string, string[]>;
  allergyTemplate: string;
  repeatTestTemplate: string;
  duplicateTherapyTemplate: string;
  staleTestTemplate: string;
  noIndicationTemplate: string;
  allergyTitle: string;
  repeatTestTitle: string;
  duplicateTherapyTitle: string;
  staleTestTitle: string;
  noIndicationTitle: string;
  unknownResult: string;
};

export type AlertCoreInput = {
  date: string;
  medicineNames: string[];
  testNames: string[];
  allergies: Allergy[];
  priorTests: DiagnosticTest[];
  priorMedicines?: Medicine[];
  visits?: Visit[];
};

export function normalizeDrug(value: string): string {
  return value.trim().toLowerCase();
}

/** Returns the group key (e.g. "penicillin") for a drug or allergy name. */
export function drugGroupFor(
  name: string,
  drugGroups: Record<string, string[]>
): string | null {
  const target = normalizeDrug(name);
  if (!target) return null;
  for (const key of Object.keys(drugGroups)) {
    const members = drugGroups[key].map(normalizeDrug);
    if (normalizeDrug(key) === target || members.includes(target)) return key;
  }
  return null;
}

export function sameDrugClass(
  a: string,
  b: string,
  drugGroups: Record<string, string[]>
): boolean {
  const left = drugGroupFor(a, drugGroups);
  const right = drugGroupFor(b, drugGroups);
  if (!left || !right) return normalizeDrug(a) === normalizeDrug(b);
  return left === right;
}

function daysBetween(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return Number.POSITIVE_INFINITY;
  return Math.round((end - start) / 86_400_000);
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

export function computeAlertsCore(
  input: AlertCoreInput,
  hospitalNames: Record<string, string>,
  config: AlertCoreConfig
): Alert[] {
  const drugGroups = config.drugGroups;
  const alerts: Alert[] = [];
  const seen = new Set<string>();

  const legacyHospital = (item: { hospitalName?: string; hospitalId?: string }) =>
    item.hospitalName?.trim() ||
    (item.hospitalId ? hospitalNames[item.hospitalId] : undefined) ||
    item.hospitalId ||
    "unknown hospital";

  for (const rawName of input.medicineNames) {
    const medicine = normalizeDrug(rawName);
    if (!medicine) continue;
    for (const allergy of input.allergies) {
      const allergyName = normalizeDrug(allergy.name);
      if (!sameDrugClass(medicine, allergyName, drugGroups)) continue;
      const key = `allergy:${medicine}:${allergy.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      alerts.push({
        type: "allergy",
        severity: "danger",
        title: config.allergyTitle,
        message: fill(config.allergyTemplate, {
          medicine: rawName,
          allergy: allergy.name,
          date: allergy.recordedAt,
          hospital: legacyHospital(allergy)
        })
      });
    }
  }

  // Duplicate therapy: new medicine in the same drug class as an already active one.
  const activePrior = (input.priorMedicines ?? []).filter(
    (item) => item.status === "active"
  );
  for (const rawName of input.medicineNames) {
    const medicine = normalizeDrug(rawName);
    if (!medicine) continue;
    for (const prior of activePrior) {
      if (!sameDrugClass(medicine, prior.name, drugGroups)) continue;
      const key = `duplicate:${medicine}:${prior.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      alerts.push({
        type: "duplicateTherapy",
        severity: "warning",
        title: config.duplicateTherapyTitle,
        message: fill(config.duplicateTherapyTemplate, {
          medicine: rawName,
          existing: prior.name,
          date: prior.prescribedAt,
          hospital: legacyHospital(prior)
        })
      });
    }
  }

  for (const rawName of input.testNames) {
    const test = normalizeDrug(rawName);
    if (!test) continue;
    const priorList = input.priorTests
      .filter((item) => normalizeDrug(item.name) === test && item.date < input.date)
      .sort((a, b) => b.date.localeCompare(a.date));
    const prior = priorList[0];
    if (!prior) continue;
    const days = daysBetween(prior.date, input.date);
    if (days >= 0 && days <= config.repeatTestWindowDays) {
      const key = `repeat:${test}:${prior.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        alerts.push({
          type: "repeatTest",
          severity: "warning",
          title: config.repeatTestTitle,
          message: fill(config.repeatTestTemplate, {
            test: prior.name,
            days,
            date: prior.date,
            hospital: legacyHospital(prior),
            result: prior.result || config.unknownResult
          })
        });
      }
    } else if (days > config.staleTestDays) {
      const key = `stale:${test}:${prior.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        alerts.push({
          type: "staleTest",
          severity: "warning",
          title: config.staleTestTitle,
          message: fill(config.staleTestTemplate, {
            test: prior.name,
            days,
            date: prior.date,
            hospital: legacyHospital(prior),
            result: prior.result || config.unknownResult
          })
        });
      }
    }
  }

  // Active medicine whose originating visit recorded neither reason nor diagnosis.
  const visits = input.visits ?? [];
  for (const prior of activePrior) {
    const visit = visits.find((item) => item.id === prior.visitId);
    if (!visit) continue;
    if (visit.reason.trim() || visit.diagnosis.trim()) continue;
    const key = `no-indication:${prior.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    alerts.push({
      type: "noIndication",
      severity: "warning",
      title: config.noIndicationTitle,
      message: fill(config.noIndicationTemplate, {
        medicine: prior.name,
        date: visit.date,
        hospital: legacyHospital(visit)
      })
    });
  }

  return alerts;
}
