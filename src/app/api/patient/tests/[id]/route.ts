import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiPatient,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { deleteTest, getTestById, updateTest } from "@/lib/repositories/clinical";
import { testPatchSchema } from "@/lib/validation";

export const PATCH = withApi<{ id: string }>(
  "/api/patient/tests/[id]",
  async (request, context, log) => {
    const result = await requireApiPatient(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const test = await getTestById(parsedId.id);
    if (!test || test.patientId !== result.patient.id) {
      return apiError("NOT_FOUND", 404);
    }

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = testPatchSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const updated = await updateTest(test.id, parsed.data);
    if (!updated) return apiError("NOT_FOUND", 404);
    return NextResponse.json(updated);
  }
);

export const DELETE = withApi<{ id: string }>(
  "/api/patient/tests/[id]",
  async (_request, context, log) => {
    const result = await requireApiPatient(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const test = await getTestById(parsedId.id);
    if (!test || test.patientId !== result.patient.id) {
      return apiError("NOT_FOUND", 404);
    }

    const deleted = await deleteTest(test.id);
    if (!deleted) return apiError("NOT_FOUND", 404);
    return NextResponse.json({ deleted: true });
  }
);
