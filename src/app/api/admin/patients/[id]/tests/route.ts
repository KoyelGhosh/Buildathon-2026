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
import { addTest, getVisitById } from "@/lib/repositories/clinical";
import { getPatient } from "@/lib/repositories/patients";
import { testCreateSchema } from "@/lib/validation";

export const POST = withApi<{ id: string }>(
  "/api/admin/patients/[id]/tests",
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
    const parsed = testCreateSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const visit = await getVisitById(parsed.data.visitId);
    if (!visit || visit.patientId !== parsedId.id) {
      return apiError("VALIDATION_FAILED", 400, {
        visitId: "Visit does not belong to this patient."
      });
    }

    const test = await addTest({
      patientId: parsedId.id,
      hospitalId: result.doctor.hospitalId,
      visitId: parsed.data.visitId,
      name: parsed.data.name,
      date: parsed.data.date,
      result: parsed.data.result ?? "",
      status: parsed.data.status ?? "ordered"
    });
    return NextResponse.json(test, { status: 201 });
  }
);
