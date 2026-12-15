import "server-only";
import { getDemoData } from "@/lib/config/load";
import type { Patient } from "@/lib/config/types";
import { getStore } from "@/lib/server/demo-store";

export type PatientListItem = Patient & { consent: boolean };

export function getPatients(): Patient[] {
  return getDemoData().patients;
}

export function getPatient(id: string): Patient | null {
  return getDemoData().patients.find((patient) => patient.id === id) ?? null;
}

export function getConsent(patientId: string, hospitalId: string): boolean {
  return getStore().consents.some(
    (consent) =>
      consent.patientId === patientId &&
      consent.hospitalId === hospitalId &&
      consent.granted
  );
}

export function setConsent(patientId: string, hospitalId: string, granted: boolean): boolean {
  const store = getStore();
  const existing = store.consents.find(
    (consent) => consent.patientId === patientId && consent.hospitalId === hospitalId
  );
  if (existing) {
    existing.granted = granted;
  } else {
    store.consents.push({ patientId, hospitalId, granted });
  }
  return granted;
}

export function listPatientsForHospital(hospitalId: string): PatientListItem[] {
  const store = getStore();
  return getPatients().map((patient) => ({
    ...patient,
    consent: store.consents.some(
      (consent) =>
        consent.patientId === patient.id &&
        consent.hospitalId === hospitalId &&
        consent.granted
    )
  }));
}
