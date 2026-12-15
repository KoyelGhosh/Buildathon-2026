import "server-only";
import type {
  Allergy,
  DiagnosticTest,
  DoctorWithHospital,
  Medicine,
  MedicineStatus,
  PatientRecordSet,
  Visit
} from "@/lib/config/types";
import { getStore } from "@/lib/server/demo-store";

export type CreateVisitInput = {
  date: string;
  reason: string;
  diagnosis: string;
  medicine?: { name: string; dose: string; status: MedicineStatus } | null;
  allergies: string[];
  test?: { name: string; result?: string } | null;
};

export function getVisits(patientId: string): Visit[] {
  return getStore()
    .visits.filter((visit) => visit.patientId === patientId)
    .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));
}

export function getLatestVisit(patientId: string): Visit | null {
  return getVisits(patientId)[0] ?? null;
}

export function getMedicines(patientId: string): Medicine[] {
  return getStore().medicines.filter((medicine) => medicine.patientId === patientId);
}

export function getMedicinesForVisit(visitId: string): Medicine[] {
  return getStore().medicines.filter((medicine) => medicine.visitId === visitId);
}

export function getMedicineById(id: string): Medicine | null {
  return getStore().medicines.find((medicine) => medicine.id === id) ?? null;
}

export function getAllergies(patientId: string): Allergy[] {
  return getStore().allergies.filter((allergy) => allergy.patientId === patientId);
}

export function getTests(patientId: string): DiagnosticTest[] {
  return getStore()
    .tests.filter((test) => test.patientId === patientId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getTestsForVisit(visitId: string): DiagnosticTest[] {
  return getStore().tests.filter((test) => test.visitId === visitId);
}

export function getRecordSet(patientId: string): PatientRecordSet {
  return {
    visits: getVisits(patientId),
    medicines: getMedicines(patientId),
    allergies: getAllergies(patientId),
    tests: getTests(patientId)
  };
}

export function createVisit(
  doctor: DoctorWithHospital,
  patientId: string,
  input: CreateVisitInput
): { visit: Visit; medicine: Medicine | null; allergies: Allergy[]; test: DiagnosticTest | null } {
  const store = getStore();
  const visit: Visit = {
    id: `VIS-${crypto.randomUUID()}`,
    patientId,
    hospitalId: doctor.hospitalId,
    doctorId: doctor.id,
    date: input.date,
    reason: input.reason,
    diagnosis: input.diagnosis,
    createdAt: new Date().toISOString()
  };
  store.visits.push(visit);

  let medicine: Medicine | null = null;
  if (input.medicine?.name) {
    medicine = {
      id: `MED-${crypto.randomUUID()}`,
      patientId,
      visitId: visit.id,
      name: input.medicine.name,
      dose: input.medicine.dose,
      status: input.medicine.status,
      prescribedAt: input.date,
      hospitalId: doctor.hospitalId
    };
    store.medicines.push(medicine);
  }

  const allergies: Allergy[] = input.allergies
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => ({
      id: `ALG-${crypto.randomUUID()}`,
      patientId,
      name,
      severity: "Recorded",
      recordedAt: input.date,
      hospitalId: doctor.hospitalId
    }));
  store.allergies.push(...allergies);

  let test: DiagnosticTest | null = null;
  if (input.test?.name) {
    test = {
      id: `TST-${crypto.randomUUID()}`,
      patientId,
      visitId: visit.id,
      name: input.test.name,
      date: input.date,
      result: input.test.result?.trim() || "ordered",
      hospitalId: doctor.hospitalId,
      status: input.test.result?.trim() ? "completed" : "ordered"
    };
    store.tests.push(test);
  }

  return { visit, medicine, allergies, test };
}

export function updateMedicine(
  id: string,
  patch: { status?: MedicineStatus; dose?: string }
): Medicine | null {
  const medicine = getStore().medicines.find((item) => item.id === id);
  if (!medicine) return null;
  if (patch.status) medicine.status = patch.status;
  if (patch.dose) medicine.dose = patch.dose;
  return medicine;
}

export function deletePatientHistory(patientId: string): void {
  const store = getStore();
  store.visits = store.visits.filter((visit) => visit.patientId !== patientId);
  store.medicines = store.medicines.filter((medicine) => medicine.patientId !== patientId);
  store.allergies = store.allergies.filter((allergy) => allergy.patientId !== patientId);
  store.tests = store.tests.filter((test) => test.patientId !== patientId);
}
