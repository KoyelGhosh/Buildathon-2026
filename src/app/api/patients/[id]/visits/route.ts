import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config/load";
import {
  apiError,
  requireApiConsent,
  requireApiDoctor,
  zodFields
} from "@/lib/api-helpers";
import { createVisit, getVisits } from "@/lib/repositories/clinical";
import { getPatient } from "@/lib/repositories/patients";
import { visitInputSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const result = await requireApiDoctor();
  if (result.error) return result.error;
  const { id } = await params;
  if (!(await getPatient(id))) return apiError("NOT_FOUND", 404);
  const denied = await requireApiConsent(result.doctor, id);
  if (denied) return denied;
  return NextResponse.json({ visits: await getVisits(id) });
}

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
  const parsed = visitInputSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const created = await createVisit(result.doctor, id, parsed.data);
  return NextResponse.json({
    visitId: created.visit.id,
    memoryStatus: getConfig().common.status.memoryUpdating
  });
}
