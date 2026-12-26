import { NextResponse } from "next/server";
import {
  apiError,
  readJsonBody,
  requireApiPatient,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { addAllergy } from "@/lib/repositories/clinical";
import { allergyCreateSchema } from "@/lib/validation";

export const POST = withApi("/api/patient/allergies", async (request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = allergyCreateSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const allergy = await addAllergy({
    patientId: result.patient.id,
    name: parsed.data.name,
    severity: parsed.data.severity ?? "Recorded",
    recordedAt: parsed.data.recordedAt
  });
  return NextResponse.json(allergy, { status: 201 });
});
