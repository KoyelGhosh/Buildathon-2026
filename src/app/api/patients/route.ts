import { NextResponse } from "next/server";
import { apiError, requireApiHospital, withApi, zodFields } from "@/lib/api-helpers";
import { listPatientsForHospitalPage } from "@/lib/repositories/patients";
import { paginationSchema } from "@/lib/validation";

export const GET = withApi("/api/patients", async (request, _context, log) => {
  const result = await requireApiHospital(log);
  if (result.error) return result.error;

  const query = Object.fromEntries(new URL(request.url).searchParams.entries());
  const parsed = paginationSchema.safeParse(query);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const { limit, offset } = parsed.data;
  const { patients, total } = await listPatientsForHospitalPage(
    result.hospital.hospitalId,
    limit,
    offset
  );
  return NextResponse.json({
    patients,
    pagination: { limit, offset, total, hasMore: offset + patients.length < total }
  });
});
