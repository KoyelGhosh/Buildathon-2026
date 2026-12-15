import { NextResponse } from "next/server";
import {
  apiError,
  readJsonBody,
  requireApiAdmin,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { createPatient, getPatients } from "@/lib/repositories/patients";
import { patientCreateSchema } from "@/lib/validation";

export const GET = withApi("/api/admin/patients", async () => {
  const result = await requireApiAdmin();
  if (result.error) return result.error;
  return NextResponse.json({ patients: await getPatients() });
});

export const POST = withApi("/api/admin/patients", async (request) => {
  const result = await requireApiAdmin();
  if (result.error) return result.error;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = patientCreateSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const patient = await createPatient({
    name: parsed.data.name,
    age: parsed.data.age,
    sex: parsed.data.sex,
    summary: parsed.data.summary ?? "",
    createdAt: parsed.data.createdAt ?? new Date().toISOString().slice(0, 10)
  });
  return NextResponse.json(patient, { status: 201 });
});
