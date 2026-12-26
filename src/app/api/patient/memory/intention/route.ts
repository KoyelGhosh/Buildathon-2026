import { NextResponse } from "next/server";
import {
  apiError,
  readJsonBody,
  requireApiPatient,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { setPatientIntention } from "@/lib/memory";
import { intentionUpdateSchema } from "@/lib/validation";

export const POST = withApi("/api/patient/memory/intention", async (request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = intentionUpdateSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const ok = await setPatientIntention(result.patient.id, parsed.data.id, parsed.data.status);
  if (!ok) return apiError("MEMORY_UNAVAILABLE", 503);
  return NextResponse.json({ ok: true });
});
