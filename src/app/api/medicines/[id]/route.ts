import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiConsent,
  requireApiDoctor,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { getMedicineById, updateMedicine } from "@/lib/repositories/clinical";
import { medicinePatchSchema } from "@/lib/validation";

export const PATCH = withApi<{ id: string }>(
  "/api/medicines/[id]",
  async (request, context, log) => {
    const result = await requireApiDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const medicine = await getMedicineById(parsedId.id);
    if (!medicine) return apiError("NOT_FOUND", 404);
    const denied = await requireApiConsent(result.doctor, medicine.patientId);
    if (denied) return denied;

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = medicinePatchSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const updated = await updateMedicine(parsedId.id, parsed.data);
    if (!updated) return apiError("NOT_FOUND", 404);
    return NextResponse.json({ id: updated.id });
  }
);
