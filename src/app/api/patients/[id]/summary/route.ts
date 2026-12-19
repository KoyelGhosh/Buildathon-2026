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
import { getRecordSet } from "@/lib/repositories/clinical";
import { getHospitalNames } from "@/lib/repositories/doctors";
import { getPatient } from "@/lib/repositories/patients";
import { buildSummaryWithMemory } from "@/lib/memory";
import { summaryInputSchema } from "@/lib/validation";

export const POST = withApi<{ id: string }>(
  "/api/patients/[id]/summary",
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
    const parsed = summaryInputSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const [records, hospitalNames] = await Promise.all([
      getRecordSet(parsedId.id),
      getHospitalNames()
    ]);
    return NextResponse.json(
      await buildSummaryWithMemory(parsedId.id, records, parsed.data.reason, hospitalNames)
    );
  }
);
