import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiConsent,
  requireApiHospital,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { getMedicineById, updateMedicine } from "@/lib/repositories/clinical";
import { medicinePatchSchema } from "@/lib/validation";

export const PATCH = withApi<{ id: string }>(
  "/api/medicines/[id]",
  async (request, context, log) => {
    const result = await requireApiHospital(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const medicine = await getMedicineById(parsedId.id);
    if (!medicine) return apiError("NOT_FOUND", 404);
    const denied = await requireApiConsent(result.hospital.hospitalId, medicine.patientId);
    if (denied) return denied;
    if (medicine.hospitalId !== result.hospital.hospitalId) {
      return apiError("FORBIDDEN", 403, {
        form: "Only the hospital that created this visit can correct its medicines."
      });
    }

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
