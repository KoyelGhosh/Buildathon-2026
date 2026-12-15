import { NextResponse } from "next/server";
import {
  apiError,
  auditLog,
  parseIdParam,
  readJsonBody,
  requireApiDoctor,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { getPatient, setConsent } from "@/lib/repositories/patients";
import { consentInputSchema } from "@/lib/validation";

export const PUT = withApi<{ id: string }>(
  "/api/patients/[id]/consent",
  async (request, context, log) => {
    const result = await requireApiDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = consentInputSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const granted = await setConsent(
      parsedId.id,
      result.doctor.hospitalId,
      parsed.data.granted
    );
    auditLog("consent_update", {
      requestId: log.requestId,
      doctorId: result.doctor.id,
      hospitalId: result.doctor.hospitalId,
      patientId: parsedId.id,
      granted
    });
    return NextResponse.json({ granted });
  }
);
