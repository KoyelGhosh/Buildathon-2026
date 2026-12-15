import { NextResponse } from "next/server";
import {
  apiError,
  readJsonBody,
  requireApiHospital,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import {
  createDoctor,
  getDoctorByEmail,
  getDoctorsByHospital
} from "@/lib/repositories/doctors";
import { hospitalDoctorCreateSchema } from "@/lib/validation";

// Hospital-scoped doctor directory (doctors are names on records, not logins).
// The hospital is always the session doctor's hospital.
export const GET = withApi("/api/hospital/doctors", async (_request, _context, log) => {
  const result = await requireApiHospital(log);
  if (result.error) return result.error;
  return NextResponse.json({
    doctors: await getDoctorsByHospital(result.hospital.hospitalId)
  });
});

export const POST = withApi("/api/hospital/doctors", async (request, _context, log) => {
  const result = await requireApiHospital(log);
  if (result.error) return result.error;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = hospitalDoctorCreateSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  if (await getDoctorByEmail(parsed.data.email)) {
    return apiError("CONFLICT", 409, { email: "A doctor with this email already exists." });
  }

  const doctor = await createDoctor({
    name: parsed.data.name,
    email: parsed.data.email,
    hospitalId: result.hospital.hospitalId,
    department: parsed.data.department,
    role: "doctor"
  });
  return NextResponse.json(doctor, { status: 201 });
});
