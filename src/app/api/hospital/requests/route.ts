import { NextResponse } from "next/server";
import { requireApiHospital, withApi } from "@/lib/api-helpers";
import { listRequestsForHospital } from "@/lib/repositories/approvals";

// Requests sent by the signed-in hospital and their statuses (Phase 4).
export const GET = withApi("/api/hospital/requests", async (_request, _context, log) => {
  const result = await requireApiHospital(log);
  if (result.error) return result.error;
  return NextResponse.json({
    requests: await listRequestsForHospital(result.hospital.hospitalId)
  });
});
