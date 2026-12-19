import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  requireApiAdminDoctor,
  requireApiConsent,
  withApi
} from "@/lib/api-helpers";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getPatient } from "@/lib/repositories/patients";

export const GET = withApi<{ id: string }>(
  "/api/admin/patients/[id]/clinical",
  async (_request, context, log) => {
    const result = await requireApiAdminDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);

    const consentError = await requireApiConsent(result.doctor.hospitalId, parsedId.id);
    if (consentError) return consentError;

    return NextResponse.json(await getRecordSet(parsedId.id));
  }
);
