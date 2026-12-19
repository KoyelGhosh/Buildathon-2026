import { NextResponse } from "next/server";
import {
  apiError,
  readJsonBody,
  requireApiPatient,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getHospitalNames } from "@/lib/repositories/doctors";
import { buildSummaryWithMemory } from "@/lib/memory";
import { summaryInputSchema } from "@/lib/validation";

// The patient's own summary: same code-built briefing, own row only.
export const POST = withApi("/api/patient/summary", async (request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = summaryInputSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const [records, hospitalNames] = await Promise.all([
    getRecordSet(result.patient.id),
    getHospitalNames()
  ]);
  return NextResponse.json(
    await buildSummaryWithMemory(result.patient.id, records, parsed.data.reason, hospitalNames)
  );
});
