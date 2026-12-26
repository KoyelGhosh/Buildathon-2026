import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { Doctor, Patient } from "@/lib/config/types";
import { getDoctorByEmail } from "@/lib/repositories/doctors";
import { getPatientByEmail } from "@/lib/repositories/patients";

export type SessionRole = "patient" | "doctor" | "admin" | null;

export type DoctorSession = {
  doctor: Doctor;
  isAdmin: boolean;
};

export async function getSessionRole(): Promise<SessionRole> {
  const session = await auth();
  const role = session?.user?.role;
  return role === "patient" || role === "doctor" || role === "admin" ? role : null;
}

export async function isSessionAdmin(): Promise<boolean> {
  return (await getSessionRole()) === "admin";
}

/**
 * Resolve the signed-in doctor, or the doctor an admin session acts through.
 * The row is re-resolved from the database on every request.
 */
export async function getSessionDoctor(): Promise<Doctor | null> {
  const session = await auth();
  const email = session?.user?.email;
  const role = session?.user?.role;
  if (!email || (role !== "doctor" && role !== "admin")) return null;
  return getDoctorByEmail(email);
}

export async function getSessionPatient(): Promise<Patient | null> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email || session?.user?.role !== "patient") return null;
  return getPatientByEmail(email);
}

/**
 * Page guard for doctor pages. Patients go to their portal; admins keep
 * access through the impersonated doctor; unapproved doctors wait at /pending.
 */
export async function requireDoctor(): Promise<DoctorSession> {
  const role = await getSessionRole();

  if (role === "patient") redirect("/patient");
  if (!role) redirect("/login");

  if (role === "admin") {
    const doctor = await getSessionDoctor();
    if (!doctor) redirect("/admin");
    return { doctor, isAdmin: true };
  }

  const doctor = await getSessionDoctor();
  if (!doctor) redirect("/login");
  if (!doctor.approved) redirect("/pending");
  return { doctor, isAdmin: false };
}

/** Page guard for patient pages: own profile only. */
export async function requirePatient(): Promise<Patient> {
  const patient = await getSessionPatient();
  if (patient) return patient;

  const role = await getSessionRole();
  if (role === "doctor" || role === "admin") redirect("/patients");
  redirect("/login");
}
