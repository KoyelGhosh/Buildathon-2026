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
import { setPatientIntention } from "@/lib/memory";
import { getPatient } from "@/lib/repositories/patients";
import { intentionUpdateSchema } from "@/lib/validation";

export const POST = withApi<{ id: string }>(
  "/api/patients/[id]/memory/intention",
  async (request, context, log) => {
    const result = await requireApiHospital(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);
    const denied = await requireApiConsent(result.hospital.hospitalId, parsedId.id);
    if (denied) return denied;

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = intentionUpdateSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const ok = await setPatientIntention(parsedId.id, parsed.data.id, parsed.data.status);
    if (!ok) return apiError("MEMORY_UNAVAILABLE", 503);
    return NextResponse.json({ ok: true });
  }
);
