import { NextResponse } from "next/server";
import {
  apiError,
  requireApiConsent,
  requireApiDoctor,
  zodFields
} from "@/lib/api-helpers";
import { answerMemory } from "@/lib/memory/demo";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getHospitalNames } from "@/lib/repositories/doctors";
import { getPatient } from "@/lib/repositories/patients";
import { memoryInputSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const result = await requireApiDoctor();
  if (result.error) return result.error;
  const { id } = await params;
  if (!(await getPatient(id))) return apiError("NOT_FOUND", 404);
  const denied = await requireApiConsent(result.doctor, id);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const parsed = memoryInputSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const [records, hospitalNames] = await Promise.all([
    getRecordSet(id),
    getHospitalNames()
  ]);
  return NextResponse.json(
    answerMemory(parsed.data.question, records, hospitalNames)
  );
}
