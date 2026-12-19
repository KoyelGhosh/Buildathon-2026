import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiAdmin,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { approveHospital } from "@/lib/repositories/doctors";
import { hospitalApproveSchema } from "@/lib/validation";

export const POST = withApi<{ id: string }>(
  "/api/admin/hospitals/[id]/approve",
  async (request, context) => {
    const result = await requireApiAdmin();
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = hospitalApproveSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const hospital = await approveHospital(parsedId.id, parsed.data.name);
    if (!hospital) return apiError("NOT_FOUND", 404);

    return NextResponse.json(hospital);
  }
);
