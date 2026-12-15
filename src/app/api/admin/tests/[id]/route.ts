import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiAdminDoctor,
  requireApiConsent,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { deleteTest, getTestById, updateTest } from "@/lib/repositories/clinical";
import { testPatchSchema } from "@/lib/validation";

export const PATCH = withApi<{ id: string }>(
  "/api/admin/tests/[id]",
  async (request, context, log) => {
    const result = await requireApiAdminDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const test = await getTestById(parsedId.id);
    if (!test) return apiError("NOT_FOUND", 404);

    const consentError = await requireApiConsent(result.doctor.hospitalId, test.patientId);
    if (consentError) return consentError;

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
  "/api/admin/tests/[id]",
  async (_request, context, log) => {
    const result = await requireApiAdminDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const test = await getTestById(parsedId.id);
    if (!test) return apiError("NOT_FOUND", 404);

    const consentError = await requireApiConsent(result.doctor.hospitalId, test.patientId);
    if (consentError) return consentError;

    const deleted = await deleteTest(test.id);
    if (!deleted) return apiError("NOT_FOUND", 404);
    return NextResponse.json({ deleted: true });
  }
);
