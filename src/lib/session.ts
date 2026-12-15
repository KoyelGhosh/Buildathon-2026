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

export async function isSessionAdmin(): Promise<boolean> {
  const session = await auth();
  return session?.user?.role === "admin";
}

export async function requireDoctor(): Promise<DoctorWithHospital> {
  const doctor = await getSessionDoctor();
  if (!doctor) redirect("/login");
  // Admin sessions act through an impersonated doctor; never lock them out
  // behind the approval gate for that doctor's hospital.
  if (!doctor.hospital.approved && !(await isSessionAdmin())) redirect("/pending");
  return doctor;
}

export async function hasConsent(
  doctor: DoctorWithHospital,
  patientId: string
): Promise<boolean> {
  return getConsent(patientId, doctor.hospitalId);
}
