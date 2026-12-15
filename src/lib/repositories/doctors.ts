import "server-only";
import { getDemoData } from "@/lib/config/load";
import type { Doctor, DoctorWithHospital, Hospital } from "@/lib/config/types";

export function getHospitals(): Hospital[] {
  return getDemoData().hospitals;
}

export function getHospitalById(id: string): Hospital | null {
  return getDemoData().hospitals.find((hospital) => hospital.id === id) ?? null;
}

export function getHospitalName(id: string): string {
  return getHospitalById(id)?.name ?? id;
}

export function getDoctors(): Doctor[] {
  return getDemoData().doctors;
}

export function getDoctorById(id: string): Doctor | null {
  return getDemoData().doctors.find((doctor) => doctor.id === id) ?? null;
}

export function getDoctorByEmail(email: string): Doctor | null {
  const needle = email.trim().toLowerCase();
  return getDemoData().doctors.find((doctor) => doctor.email.toLowerCase() === needle) ?? null;
}

export function withHospital(doctor: Doctor): DoctorWithHospital | null {
  const hospital = getHospitalById(doctor.hospitalId);
  return hospital ? { ...doctor, hospital } : null;
}

export function getDoctorWithHospitalByEmail(email: string): DoctorWithHospital | null {
  const doctor = getDoctorByEmail(email);
  return doctor ? withHospital(doctor) : null;
}

export function getDoctorWithHospitalById(id: string): DoctorWithHospital | null {
  const doctor = getDoctorById(id);
  return doctor ? withHospital(doctor) : null;
}
