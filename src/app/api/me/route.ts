import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { apiError, withApi } from "@/lib/api-helpers";
import { getSessionDoctor, getSessionPatient, getSessionRole } from "@/lib/session";

// Signed-in principal: a patient, a doctor, or the dev-only admin session.
export const GET = withApi("/api/me", async (_request, _context, log) => {
  const role = await getSessionRole();
  if (!role) return apiError("UNAUTHORIZED", 401);

  if (role === "patient") {
    const patient = await getSessionPatient();
    if (!patient) return apiError("UNAUTHORIZED", 401);
    log.patientId = patient.id;
    return NextResponse.json({ role, patient });
  }

  const doctor = await getSessionDoctor();
  if (!doctor) return apiError("UNAUTHORIZED", 401);
  log.doctorId = doctor.id;

  if (role === "admin") {
    const session = await auth();
    return NextResponse.json({
      role,
      admin: { email: session?.user?.email ?? null },
      doctor
    });
  }

  return NextResponse.json({ role, doctor });
});
