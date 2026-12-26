import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  requireApiPatient,
  withApi
} from "@/lib/api-helpers";
import { deleteAllergy, getAllergyById } from "@/lib/repositories/clinical";

export const DELETE = withApi<{ id: string }>(
  "/api/patient/allergies/[id]",
  async (_request, context, log) => {
    const result = await requireApiPatient(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const allergy = await getAllergyById(parsedId.id);
    if (!allergy || allergy.patientId !== result.patient.id) {
      return apiError("NOT_FOUND", 404);
    }

    const deleted = await deleteAllergy(allergy.id);
    if (!deleted) return apiError("NOT_FOUND", 404);
    return NextResponse.json({ deleted: true });
  }
);
