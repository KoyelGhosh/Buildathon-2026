import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { Hospital, DoctorWithHospital, Patient } from "@/lib/config/types";
import {
  getDoctorWithHospitalByEmail,
  getHospitalByEmail
} from "@/lib/repositories/doctors";
import { getPatientByEmail } from "@/lib/repositories/patients";

export type SessionRole = "patient" | "hospital" | "admin" | null;

/** A signed-in hospital (or the hospital an admin session acts through). */
export type HospitalSession = {
  hospitalId: string;
  hospital: Hospital;
  hospitalEmail: string | null;
  isAdmin: boolean;
  /** Set only for admin sessions (the impersonated doctor), else null. */
  doctorId: string | null;
};

export async function getSessionRole(): Promise<SessionRole> {
  const session = await auth();
  const role = session?.user?.role;
  return role === "patient" || role === "hospital" || role === "admin" ? role : null;
}

export async function isSessionAdmin(): Promise<boolean> {
  return (await getSessionRole()) === "admin";
}

/**
 * Admin sessions act through a doctor row so existing clinical flows keep
 * working. The doctor/hospital is re-resolved from the database per request.
 */
export async function getSessionDoctor(): Promise<DoctorWithHospital | null> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email || session?.user?.role !== "admin") return null;
  return getDoctorWithHospitalByEmail(email);
}

export async function getSessionPatient(): Promise<Patient | null> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email || session?.user?.role !== "patient") return null;
  return getPatientByEmail(email);
}

export async function getSessionHospital(): Promise<HospitalSession | null> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email || session?.user?.role !== "hospital") return null;
  const hospital = await getHospitalByEmail(email);
  if (!hospital) return null;
  return {
    hospitalId: hospital.id,
    hospital,
    hospitalEmail: email,
    isAdmin: false,
    doctorId: null
  };
}

/** Page guard for hospital pages. Patients go to their portal, admins keep access. */
export async function requireHospital(): Promise<HospitalSession> {
  const role = await getSessionRole();

  if (role === "patient") redirect("/patient");

  if (role === "admin") {
    const doctor = await getSessionDoctor();
    if (!doctor) redirect("/admin");
    return {
      hospitalId: doctor.hospitalId,
      hospital: doctor.hospital,
      hospitalEmail: doctor.email,
      isAdmin: true,
      doctorId: doctor.id
    };
  }

  const hospitalSession = await getSessionHospital();
  if (!hospitalSession) redirect("/login");
  if (!hospitalSession.hospital.approved) redirect("/pending");
  return hospitalSession;
}

/** Page guard for patient pages: own profile only. */
export async function requirePatient(): Promise<Patient> {
  const patient = await getSessionPatient();
  if (patient) return patient;

  const role = await getSessionRole();
  if (role === "hospital" || role === "admin") redirect("/patients");
  redirect("/login");
}
