import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  requireApiAdmin,
  withApi
} from "@/lib/api-helpers";
import { approveDoctor, getDoctorById } from "@/lib/repositories/doctors";

export const POST = withApi<{ id: string }>(
  "/api/admin/doctors/[id]/approve",
  async (_request, context) => {
    const result = await requireApiAdmin();
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getDoctorById(parsedId.id))) return apiError("NOT_FOUND", 404);
    const doctor = await approveDoctor(parsedId.id);
    if (!doctor) return apiError("NOT_FOUND", 404);
    return NextResponse.json(doctor);
  }
);
