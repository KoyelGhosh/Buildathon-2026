import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiAdmin,
  requireApiAdminDoctor,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { countVisitsByDoctor } from "@/lib/repositories/clinical";
import {
  deleteDoctor,
  getDoctorByEmail,
  getDoctorById,
  getHospitalById,
  updateDoctor
} from "@/lib/repositories/doctors";
import { doctorPatchSchema } from "@/lib/validation";

export const PATCH = withApi<{ id: string }>(
  "/api/admin/doctors/[id]",
  async (request, context) => {
    const result = await requireApiAdmin();
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getDoctorById(parsedId.id))) return apiError("NOT_FOUND", 404);

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = doctorPatchSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    if (parsed.data.hospitalId && !(await getHospitalById(parsed.data.hospitalId))) {
      return apiError("VALIDATION_FAILED", 400, { hospitalId: "Unknown hospital." });
    }
    if (parsed.data.email) {
      const existing = await getDoctorByEmail(parsed.data.email);
      if (existing && existing.id !== parsedId.id) {
        return apiError("CONFLICT", 409, { email: "A doctor with this email already exists." });
      }
    }

    const doctor = await updateDoctor(parsedId.id, parsed.data);
    if (!doctor) return apiError("NOT_FOUND", 404);
    return NextResponse.json(doctor);
  }
);

export const DELETE = withApi<{ id: string }>(
  "/api/admin/doctors/[id]",
  async (_request, context, log) => {
    const result = await requireApiAdminDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getDoctorById(parsedId.id))) return apiError("NOT_FOUND", 404);

    if (parsedId.id === result.doctor.id) {
      return apiError("CONFLICT", 409, {
        form: "Cannot delete the doctor this admin session is signed in as."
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
