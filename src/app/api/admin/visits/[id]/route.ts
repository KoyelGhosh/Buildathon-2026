import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  requireApiAdminDoctor,
  requireApiConsent,
  withApi
} from "@/lib/api-helpers";
import { deleteVisit, getVisitById } from "@/lib/repositories/clinical";

export const DELETE = withApi<{ id: string }>(
  "/api/admin/visits/[id]",
  async (_request, context, log) => {
    const result = await requireApiAdminDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const visit = await getVisitById(parsedId.id);
    if (!visit) return apiError("NOT_FOUND", 404);

    const consentError = await requireApiConsent(result.doctor.hospitalId, visit.patientId);
    if (consentError) return consentError;

    const deleted = await deleteVisit(visit.id);
    if (!deleted) return apiError("NOT_FOUND", 404);
    return NextResponse.json({ deleted: true });
  }
);
