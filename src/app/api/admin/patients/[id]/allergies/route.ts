import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiAdminDoctor,
  requireApiConsent,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { addAllergy } from "@/lib/repositories/clinical";
import { getPatient } from "@/lib/repositories/patients";
import { allergyCreateSchema } from "@/lib/validation";

export const POST = withApi<{ id: string }>(
  "/api/admin/patients/[id]/allergies",
  async (request, context, log) => {
    const result = await requireApiAdminDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);

    const consentError = await requireApiConsent(result.doctor.hospitalId, parsedId.id);
    if (consentError) return consentError;

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = allergyCreateSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const allergy = await addAllergy({
      patientId: parsedId.id,
      hospitalId: result.doctor.hospitalId,
      name: parsed.data.name,
      severity: parsed.data.severity ?? "Recorded",
      recordedAt: parsed.data.recordedAt
    });
    return NextResponse.json(allergy, { status: 201 });
  }
);
