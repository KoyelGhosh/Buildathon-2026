import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  requireApiAdminDoctor,
  requireApiConsent,
  withApi
} from "@/lib/api-helpers";
import { deleteMedicine, getMedicineById } from "@/lib/repositories/clinical";

export const DELETE = withApi<{ id: string }>(
  "/api/admin/medicines/[id]",
  async (_request, context, log) => {
    const result = await requireApiAdminDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const medicine = await getMedicineById(parsedId.id);
    if (!medicine) return apiError("NOT_FOUND", 404);

    const consentError = await requireApiConsent(result.doctor.hospitalId, medicine.patientId);
    if (consentError) return consentError;

    const deleted = await deleteMedicine(medicine.id);
    if (!deleted) return apiError("NOT_FOUND", 404);
    return NextResponse.json({ deleted: true });
  }
);
