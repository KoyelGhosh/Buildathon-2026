import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  requireApiConsent,
  requireApiDoctor,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { getVisitsPage } from "@/lib/repositories/clinical";
import { getPatient } from "@/lib/repositories/patients";
import { paginationSchema } from "@/lib/validation";

export const GET = withApi<{ id: string }>(
  "/api/patients/[id]/visits",
  async (request, context, log) => {
    const result = await requireApiDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);
    const denied = await requireApiConsent(result.doctor.id, parsedId.id);
    if (denied) return denied;

    const query = Object.fromEntries(new URL(request.url).searchParams.entries());
    const parsed = paginationSchema.safeParse(query);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const { limit, offset } = parsed.data;
    const { visits, total } = await getVisitsPage(parsedId.id, limit, offset);
    return NextResponse.json({
      visits,
      pagination: { limit, offset, total, hasMore: offset + visits.length < total }
    });
  }
);
