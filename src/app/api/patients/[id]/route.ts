import { NextResponse } from "next/server";
import { apiError, parseIdParam, requireApiHospital, withApi } from "@/lib/api-helpers";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getConsent, getPatient } from "@/lib/repositories/patients";

export const GET = withApi<{ id: string }>("/api/patients/[id]", async (_request, context, log) => {
  const result = await requireApiHospital(log);
  if (result.error) return result.error;

  const raw = await context.params;
  const parsedId = parseIdParam(raw.id);
  if (parsedId.error) return parsedId.error;

  const patient = await getPatient(parsedId.id);
  if (!patient) return apiError("NOT_FOUND", 404);

  const consent = await getConsent(parsedId.id, result.hospital.hospitalId);
  return NextResponse.json({
    patient,
    consent,
    records: consent ? await getRecordSet(parsedId.id) : null
  });
});
