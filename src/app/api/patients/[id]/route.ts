import { NextResponse } from "next/server";
import { apiError, requireApiDoctor } from "@/lib/api-helpers";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getConsent, getPatient } from "@/lib/repositories/patients";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const result = await requireApiDoctor();
  if (result.error) return result.error;
  const { id } = await params;
  const patient = await getPatient(id);
  if (!patient) return apiError("NOT_FOUND", 404);
  const consent = await getConsent(id, result.doctor.hospitalId);
  return NextResponse.json({
    patient,
    consent,
    records: consent ? await getRecordSet(id) : null
  });
}
