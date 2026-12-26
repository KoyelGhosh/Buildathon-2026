import { NextResponse } from "next/server";
import {
  apiError,
  enforceMemoryRateLimit,
  readJsonBody,
  requireApiPatient,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { answerMemoryQuestion } from "@/lib/memory";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getHospitalNames } from "@/lib/repositories/doctors";
import { memoryInputSchema } from "@/lib/validation";

// "What do you remember?" for the patient's own records.
export const POST = withApi("/api/patient/memory", async (request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;

  const limited = enforceMemoryRateLimit(`patient:${result.patient.id}`);
  if (limited) return limited;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = memoryInputSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const [records, hospitalNames] = await Promise.all([
    getRecordSet(result.patient.id),
    getHospitalNames()
  ]);
  return NextResponse.json(
    await answerMemoryQuestion(result.patient.id, parsed.data.question, records, hospitalNames)
  );
});
