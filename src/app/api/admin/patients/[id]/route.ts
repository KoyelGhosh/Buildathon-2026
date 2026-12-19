import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiAdmin,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import {
  deletePatient,
  getPatient,
  updatePatient
} from "@/lib/repositories/patients";
import { patientPatchSchema } from "@/lib/validation";

export const PATCH = withApi<{ id: string }>(
  "/api/admin/patients/[id]",
  async (request, context) => {
    const result = await requireApiAdmin();
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = patientPatchSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const patient = await updatePatient(parsedId.id, parsed.data);
    if (!patient) return apiError("NOT_FOUND", 404);
    return NextResponse.json(patient);
  }
);

export const DELETE = withApi<{ id: string }>(
  "/api/admin/patients/[id]",
  async (_request, context) => {
    const result = await requireApiAdmin();
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);

    // FK cascades remove the patient's consents and clinical history.
    const deleted = await deletePatient(parsedId.id);
    if (!deleted) return apiError("NOT_FOUND", 404);
    return NextResponse.json({ deleted: true });
  }
);
