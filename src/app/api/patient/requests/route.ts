import { NextResponse } from "next/server";
import { requireApiPatient, withApi } from "@/lib/api-helpers";
import { listPendingRequestsForPatient } from "@/lib/repositories/approvals";

// Pending approval requests for the signed-in patient only.
export const GET = withApi("/api/patient/requests", async (_request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;
  return NextResponse.json({
    requests: await listPendingRequestsForPatient(result.patient.id)
  });
});
