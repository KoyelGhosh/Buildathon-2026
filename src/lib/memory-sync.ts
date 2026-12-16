import "server-only";
import type { PatientRecordSet, Visit } from "@/lib/config/types";
import { memoryMode, rememberVisit, type MemoryMode, type RememberResult } from "@/lib/memory";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getHospitalNames } from "@/lib/repositories/doctors";
import { getPatient, getPatients } from "@/lib/repositories/patients";

function visitInput(
  patientId: string,
  patientName: string,
  records: PatientRecordSet,
  hospitalNames: Record<string, string>,
  visit: Visit
) {
  return {
    patientId,
    patientName,
    hospitalName: hospitalNames[visit.hospitalId] ?? visit.hospitalId,
    visit,
    medicines: records.medicines.filter((medicine) => medicine.visitId === visit.id),
    allergies: records.allergies.filter(
      (allergy) =>
        allergy.recordedAt === visit.date && allergy.hospitalId === visit.hospitalId
    ),
    tests: records.tests.filter((test) => test.visitId === visit.id)
  };
}

/**
 * Re-add one visit source under its existing `visit-<id>` externalId. Used
 * after Postgres edits a visit or one of its medicines so Geniffy retracts
 * facts that no longer hold. Never throws.
 */
export async function syncVisitMemory(
  patientId: string,
  visitId: string
): Promise<RememberResult> {
  if (memoryMode() === "demo") return { status: "demo" };
  try {
    const [patient, records, hospitalNames] = await Promise.all([
      getPatient(patientId),
      getRecordSet(patientId),
      getHospitalNames()
    ]);
    const visit = records.visits.find((item) => item.id === visitId);
    if (!patient || !visit) return { status: "unavailable" };
    return await rememberVisit(visitInput(patient.id, patient.name, records, hospitalNames, visit));
  } catch {
    console.warn(
      JSON.stringify({
        type: "memory_error",
        op: "sync_visit",
        patientId,
        requestId: null
      })
    );
    return { status: "unavailable" };
  }
}

export type MemorySyncResult = {
  provider: MemoryMode;
  patients: number;
  visits: number;
  saved: number;
  unavailable: number;
};

/**
 * Backfill every Postgres visit into its patient's Geniffy space. Re-running
 * updates each `visit-<id>` source instead of adding duplicates.
 */
export async function syncAllMemory(): Promise<MemorySyncResult> {
  const provider = memoryMode();
  const patients = await getPatients();
  if (provider === "demo") {
    return { provider, patients: patients.length, visits: 0, saved: 0, unavailable: 0 };
  }

  const hospitalNames = await getHospitalNames();
  let visits = 0;
  let saved = 0;
  let unavailable = 0;

  for (const patient of patients) {
    const records = await getRecordSet(patient.id);
    for (const visit of records.visits) {
      visits += 1;
      const result = await rememberVisit(
        visitInput(patient.id, patient.name, records, hospitalNames, visit)
      );
      if (result.status === "saved") saved += 1;
      else unavailable += 1;
    }
  }

  return { provider, patients: patients.length, visits, saved, unavailable };
}
