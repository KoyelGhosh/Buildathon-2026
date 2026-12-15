import { NextResponse } from "next/server";
import {
  apiError,
  readJsonBody,
  requireApiPatient,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { updatePatient } from "@/lib/repositories/patients";
import { patientProfilePatchSchema } from "@/lib/validation";

// The signed-in patient's own profile. Email is the Google identity and is
// read-only; only this row is ever returned or written.
export const GET = withApi("/api/patient/me", async (_request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;
  return NextResponse.json({ patient: result.patient });
});

export const PATCH = withApi("/api/patient/me", async (request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = patientProfilePatchSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const patient = await updatePatient(result.patient.id, parsed.data);
  if (!patient) return apiError("NOT_FOUND", 404);
  return NextResponse.json({ patient });
});
