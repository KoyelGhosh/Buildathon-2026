import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  requireApiConsent,
  requireApiDoctor,
  withApi
} from "@/lib/api-helpers";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getPatient } from "@/lib/repositories/patients";

// Doctors only ever see patients whose consent is currently granted to them.
export const GET = withApi<{ id: string }>("/api/patients/[id]", async (_request, context, log) => {
  const result = await requireApiDoctor(log);
  if (result.error) return result.error;

  const raw = await context.params;
  const parsedId = parseIdParam(raw.id);
  if (parsedId.error) return parsedId.error;

  const denied = await requireApiConsent(result.doctor.id, parsedId.id);
  if (denied) return denied;

  const patient = await getPatient(parsedId.id);
  if (!patient) return apiError("NOT_FOUND", 404);

  return NextResponse.json({
    patient,
    consent: true,
    records: await getRecordSet(parsedId.id)
  });
});
