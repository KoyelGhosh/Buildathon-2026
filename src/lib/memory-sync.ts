import "server-only";
import { memoryMode, rememberVisit, type MemoryMode } from "@/lib/memory";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getHospitalNames } from "@/lib/repositories/doctors";
import { getPatients } from "@/lib/repositories/patients";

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
      const result = await rememberVisit({
        patientId: patient.id,
        patientName: patient.name,
        hospitalName: hospitalNames[visit.hospitalId] ?? visit.hospitalId,
        visit,
        medicines: records.medicines.filter((medicine) => medicine.visitId === visit.id),
        allergies: records.allergies.filter(
          (allergy) =>
            allergy.recordedAt === visit.date && allergy.hospitalId === visit.hospitalId
        ),
        tests: records.tests.filter((test) => test.visitId === visit.id)
      });
      if (result.status === "saved") saved += 1;
      else unavailable += 1;
    }
  }

  return { provider, patients: patients.length, visits, saved, unavailable };
}
