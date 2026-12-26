import { NextResponse } from "next/server";
import {
  apiError,
  enforceMemoryRateLimit,
  parseIdParam,
  readJsonBody,
  requireApiConsent,
  requireApiHospital,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { answerMemoryQuestion } from "@/lib/memory";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getHospitalNames } from "@/lib/repositories/doctors";
import { getPatient } from "@/lib/repositories/patients";
import { memoryInputSchema } from "@/lib/validation";

export const POST = withApi<{ id: string }>(
  "/api/patients/[id]/memory",
  async (request, context, log) => {
    const result = await requireApiHospital(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);
    const denied = await requireApiConsent(result.hospital.hospitalId, parsedId.id);
    if (denied) return denied;
    const limited = enforceMemoryRateLimit(
      `hospital:${result.hospital.hospitalId}:${parsedId.id}`
    );
    if (limited) return limited;

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = memoryInputSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const [records, hospitalNames] = await Promise.all([
      getRecordSet(parsedId.id),
      getHospitalNames()
    ]);
    return NextResponse.json(
      await answerMemoryQuestion(parsedId.id, parsed.data.question, records, hospitalNames)
    );
  }
);
