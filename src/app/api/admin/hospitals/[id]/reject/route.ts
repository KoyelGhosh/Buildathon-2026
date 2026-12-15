import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  requireApiAdmin,
  withApi
} from "@/lib/api-helpers";
import { rejectPendingHospital } from "@/lib/repositories/doctors";

export const POST = withApi<{ id: string }>(
  "/api/admin/hospitals/[id]/reject",
  async (_request, context) => {
    const result = await requireApiAdmin();
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const outcome = await rejectPendingHospital(parsedId.id);
    if (outcome === "not_found") return apiError("NOT_FOUND", 404);
    if (outcome === "not_pending") {
      return apiError("CONFLICT", 409, {
        form: "Only pending hospitals can be rejected. Use revoke approval for an approved hospital."
      });
    }
    if (outcome === "has_visits") {
      return apiError("CONFLICT", 409, {
        form: "This hospital has recorded visits and cannot be rejected."
      });
    }

    return NextResponse.json({ id: parsedId.id, rejected: true });
  }
);
