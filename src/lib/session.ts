import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { DoctorWithHospital } from "@/lib/config/types";
import { getDoctorWithHospitalByEmail } from "@/lib/repositories/doctors";
import { getConsent } from "@/lib/repositories/patients";

export async function getSessionDoctor(): Promise<DoctorWithHospital | null> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return null;
  return getDoctorWithHospitalByEmail(email);
}

export async function requireDoctor(): Promise<DoctorWithHospital> {
  const doctor = await getSessionDoctor();
  if (!doctor) redirect("/login");
  return doctor;
}

export function hasConsent(doctor: DoctorWithHospital, patientId: string): boolean {
  return getConsent(patientId, doctor.hospitalId);
}
