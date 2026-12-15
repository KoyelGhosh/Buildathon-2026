import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config/load";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiConsent,
  requireApiDoctor,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { createVisit, getVisitsPage } from "@/lib/repositories/clinical";
import { getPatient } from "@/lib/repositories/patients";
import { paginationSchema, visitInputSchema } from "@/lib/validation";

export const GET = withApi<{ id: string }>(
  "/api/patients/[id]/visits",
  async (request, context, log) => {
    const result = await requireApiDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);
    const denied = await requireApiConsent(result.doctor, parsedId.id);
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

export const POST = withApi<{ id: string }>(
  "/api/patients/[id]/visits",
  async (request, context, log) => {
    const result = await requireApiDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);
    const denied = await requireApiConsent(result.doctor, parsedId.id);
    if (denied) return denied;

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = visitInputSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const created = await createVisit(result.doctor, parsedId.id, parsed.data);
    return NextResponse.json({
      visitId: created.visit.id,
      memoryStatus: getConfig().common.status.memoryUpdating
    });
  }
);
