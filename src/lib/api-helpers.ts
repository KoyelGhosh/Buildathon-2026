import { NextResponse } from "next/server";
import type { DoctorWithHospital } from "@/lib/config/types";
import { getSessionDoctor } from "@/lib/session";
import { getConsent } from "@/lib/repositories/patients";

export function apiError(
  code: string,
  status: number,
  fields?: Record<string, string>
): NextResponse {
  return NextResponse.json({ error: { code, ...(fields ? { fields } : {}) } }, { status });
}

export async function requireApiDoctor(): Promise<
  { doctor: DoctorWithHospital; error?: never } | { doctor?: never; error: NextResponse }
> {
  const doctor = await getSessionDoctor();
  if (!doctor) return { error: apiError("UNAUTHORIZED", 401) };
  return { doctor };
}

export async function requireApiConsent(
  doctor: DoctorWithHospital,
  patientId: string
): Promise<NextResponse | null> {
  if (!(await getConsent(patientId, doctor.hospitalId))) {
    return apiError("FORBIDDEN_CONSENT", 403);
  }
  return null;
}

export function zodFields(error: { issues: { path: PropertyKey[]; message: string }[] }): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "form";
    fields[key] = issue.message;
  }
  return fields;
}
