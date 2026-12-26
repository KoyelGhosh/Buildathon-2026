import type { DiagnosticTest, PatientRecordSet, Visit } from "@/lib/config/types";

export function hospitalLabel(name: string | null | undefined): string {
  const trimmed = (name ?? "").trim();
  return trimmed || "unknown hospital";
}

/** Hospital recorded on a visit on this date, or empty when none matches. */
export function hospitalForDate(visits: Visit[], date: string): string {
  const match = visits.find((visit) => visit.date === date);
  return match?.hospitalName?.trim() ?? "";
}

/** Hospital recorded on the test's visit (or a same-date visit), or empty. */
export function hospitalForTest(visits: Visit[], test: DiagnosticTest): string {
  const byVisit = visits.find((visit) => visit.id === test.visitId);
  if (byVisit?.hospitalName?.trim()) return byVisit.hospitalName.trim();
  return hospitalForDate(visits, test.date);
}

export function hospitalsByVisitId(records: PatientRecordSet): Record<string, string> {
  return Object.fromEntries(
    records.visits.map((visit) => [visit.id, hospitalLabel(visit.hospitalName)])
  );
}
