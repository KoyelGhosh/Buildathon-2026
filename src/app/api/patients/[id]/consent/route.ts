import { NextResponse } from "next/server";
import { apiError, requireApiDoctor, zodFields } from "@/lib/api-helpers";
import { getPatient, setConsent } from "@/lib/repositories/patients";
import { consentInputSchema } from "@/lib/validation";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const result = await requireApiDoctor();
  if (result.error) return result.error;
  const { id } = await params;
  if (!(await getPatient(id))) return apiError("NOT_FOUND", 404);
  const body = await request.json().catch(() => null);
  const parsed = consentInputSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }
  const granted = await setConsent(id, result.doctor.hospitalId, parsed.data.granted);
  return NextResponse.json({ granted });
}
