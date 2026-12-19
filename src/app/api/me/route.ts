import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { apiError, withApi } from "@/lib/api-helpers";
import {
  getSessionDoctor,
  getSessionHospital,
  getSessionPatient,
  getSessionRole
} from "@/lib/session";

// Signed-in principal: a patient, a hospital, or the dev-only admin session.
export const GET = withApi("/api/me", async (_request, _context, log) => {
  const role = await getSessionRole();
  if (!role) return apiError("UNAUTHORIZED", 401);

  if (role === "patient") {
    const patient = await getSessionPatient();
    if (!patient) return apiError("UNAUTHORIZED", 401);
    log.patientId = patient.id;
    return NextResponse.json({ role, patient });
  }

  if (role === "hospital") {
    const hospital = await getSessionHospital();
    if (!hospital) return apiError("UNAUTHORIZED", 401);
    log.hospitalId = hospital.hospitalId;
    return NextResponse.json({ role, hospital: hospital.hospital });
  }

  const doctor = await getSessionDoctor();
  if (doctor) {
    log.doctorId = doctor.id;
    log.hospitalId = doctor.hospitalId;
  }
  const session = await auth();
  return NextResponse.json({
    role,
    admin: { email: session?.user?.email ?? null },
    ...(doctor
      ? {
          doctor: { id: doctor.id, name: doctor.name, email: doctor.email },
          hospital: doctor.hospital
        }
      : {})
  });
});
