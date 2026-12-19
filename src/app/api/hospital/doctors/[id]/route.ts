import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiHospital,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { countVisitsByDoctor } from "@/lib/repositories/clinical";
import {
  deleteDoctor,
  getDoctorByEmail,
  getDoctorById,
  updateDoctor
} from "@/lib/repositories/doctors";
import { doctorPatchSchema } from "@/lib/validation";

async function loadOwnDoctor(id: string, hospitalId: string) {
  const doctor = await getDoctorById(id);
  return doctor && doctor.hospitalId === hospitalId ? doctor : null;
}

export const PATCH = withApi<{ id: string }>(
  "/api/hospital/doctors/[id]",
  async (request, context, log) => {
    const result = await requireApiHospital(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await loadOwnDoctor(parsedId.id, result.hospital.hospitalId))) {
      return apiError("NOT_FOUND", 404);
    }

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = doctorPatchSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    if (parsed.data.email) {
      const existing = await getDoctorByEmail(parsed.data.email);
      if (existing && existing.id !== parsedId.id) {
        return apiError("CONFLICT", 409, { email: "A doctor with this email already exists." });
      }
    }

    // Hospital-scoped edits cannot move a doctor to another hospital or
    // change the directory role.
    const doctor = await updateDoctor(parsedId.id, {
      name: parsed.data.name,
      email: parsed.data.email,
      department: parsed.data.department
    });
    if (!doctor) return apiError("NOT_FOUND", 404);
    return NextResponse.json(doctor);
  }
);

export const DELETE = withApi<{ id: string }>(
  "/api/hospital/doctors/[id]",
  async (_request, context, log) => {
    const result = await requireApiHospital(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await loadOwnDoctor(parsedId.id, result.hospital.hospitalId))) {
      return apiError("NOT_FOUND", 404);
    }

    if (parsedId.id === result.hospital.doctorId) {
      return apiError("CONFLICT", 409, {
        form: "Cannot delete the doctor this session is signed in as."
      });
    }
    if ((await countVisitsByDoctor(parsedId.id)) > 0) {
      return apiError("CONFLICT", 409, { form: "This doctor has recorded visits and cannot be deleted." });
    }

    const deleted = await deleteDoctor(parsedId.id);
    if (!deleted) return apiError("NOT_FOUND", 404);
    return NextResponse.json({ deleted: true });
  }
);
