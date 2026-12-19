import { NextResponse } from "next/server";
import {
  apiError,
  readJsonBody,
  requireApiAdmin,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import {
  createDoctor,
  getDoctorByEmail,
  getDoctors,
  getHospitalById
} from "@/lib/repositories/doctors";
import { doctorCreateSchema } from "@/lib/validation";

export const GET = withApi("/api/admin/doctors", async () => {
  const result = await requireApiAdmin();
  if (result.error) return result.error;
  return NextResponse.json({ doctors: await getDoctors() });
});

export const POST = withApi("/api/admin/doctors", async (request) => {
  const result = await requireApiAdmin();
  if (result.error) return result.error;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = doctorCreateSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  if (!(await getHospitalById(parsed.data.hospitalId))) {
    return apiError("VALIDATION_FAILED", 400, { hospitalId: "Unknown hospital." });
  }
  if (await getDoctorByEmail(parsed.data.email)) {
    return apiError("CONFLICT", 409, { email: "A doctor with this email already exists." });
  }

  const doctor = await createDoctor({
    name: parsed.data.name,
    email: parsed.data.email,
    hospitalId: parsed.data.hospitalId,
    department: parsed.data.department,
    role: parsed.data.role ?? "doctor"
  });
  return NextResponse.json(doctor, { status: 201 });
});
