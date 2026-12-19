import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiAdmin,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import {
  getHospitalByCode,
  updateHospital
} from "@/lib/repositories/doctors";
import { hospitalPatchSchema } from "@/lib/validation";

export const PATCH = withApi<{ id: string }>(
  "/api/admin/hospitals/[id]",
  async (request, context) => {
    const result = await requireApiAdmin();
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = hospitalPatchSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    if (parsed.data.code) {
      const existing = await getHospitalByCode(parsed.data.code);
      if (existing && existing.id !== parsedId.id) {
        return apiError("CONFLICT", 409, { code: "A hospital with this code already exists." });
      }
    }

    const hospital = await updateHospital(parsedId.id, parsed.data);
    if (!hospital) return apiError("NOT_FOUND", 404);
    return NextResponse.json(hospital);
  }
);
