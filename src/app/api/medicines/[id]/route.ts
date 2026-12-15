import { NextResponse } from "next/server";
import {
  apiError,
  requireApiConsent,
  requireApiDoctor,
  zodFields
} from "@/lib/api-helpers";
import { getMedicineById, updateMedicine } from "@/lib/repositories/clinical";
import { medicinePatchSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const result = await requireApiDoctor();
  if (result.error) return result.error;
  const { id } = await params;
  const medicine = await getMedicineById(id);
  if (!medicine) return apiError("NOT_FOUND", 404);
  const denied = await requireApiConsent(result.doctor, medicine.patientId);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const parsed = medicinePatchSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const updated = await updateMedicine(id, parsed.data);
  return NextResponse.json({ id: updated?.id ?? id });
}
