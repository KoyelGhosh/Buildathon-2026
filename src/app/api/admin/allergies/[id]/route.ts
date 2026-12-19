import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  requireApiAdminDoctor,
  requireApiConsent,
  withApi
} from "@/lib/api-helpers";
import { deleteAllergy, getAllergyById } from "@/lib/repositories/clinical";

export const DELETE = withApi<{ id: string }>(
  "/api/admin/allergies/[id]",
  async (_request, context, log) => {
    const result = await requireApiAdminDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const allergy = await getAllergyById(parsedId.id);
    if (!allergy) return apiError("NOT_FOUND", 404);

    const consentError = await requireApiConsent(result.doctor.hospitalId, allergy.patientId);
    if (consentError) return consentError;

    const deleted = await deleteAllergy(allergy.id);
    if (!deleted) return apiError("NOT_FOUND", 404);
    return NextResponse.json({ deleted: true });
  }
);
