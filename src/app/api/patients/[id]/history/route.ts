import { NextResponse } from "next/server";
import { apiError, requireApiConsent, requireApiDoctor } from "@/lib/api-helpers";
import { deletePatientHistory } from "@/lib/repositories/clinical";
import { getPatient } from "@/lib/repositories/patients";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const result = await requireApiDoctor();
  if (result.error) return result.error;
  const { id } = await params;
  if (!(await getPatient(id))) return apiError("NOT_FOUND", 404);
  const denied = await requireApiConsent(result.doctor, id);
  if (denied) return denied;

  await deletePatientHistory(id);
  return NextResponse.json({ deleted: true });
}
