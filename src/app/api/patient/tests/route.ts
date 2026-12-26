import { NextResponse } from "next/server";
import {
  apiError,
  readJsonBody,
  requireApiPatient,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { addTest, getVisitById } from "@/lib/repositories/clinical";
import { testCreateSchema } from "@/lib/validation";

export const POST = withApi("/api/patient/tests", async (request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = testCreateSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const visit = await getVisitById(parsed.data.visitId);
  if (!visit || visit.patientId !== result.patient.id) {
    return apiError("VALIDATION_FAILED", 400, {
      visitId: "Visit does not belong to this patient."
    });
  }

  const test = await addTest({
    patientId: result.patient.id,
    visitId: parsed.data.visitId,
    name: parsed.data.name,
    date: parsed.data.date,
    result: parsed.data.result ?? "",
    status: parsed.data.status ?? "ordered"
  });
  return NextResponse.json(test, { status: 201 });
});
