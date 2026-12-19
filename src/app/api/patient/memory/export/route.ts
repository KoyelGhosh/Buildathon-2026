import { NextResponse } from "next/server";
import { apiError, requireApiPatient, withApi } from "@/lib/api-helpers";
import { getRecordSet } from "@/lib/repositories/clinical";
import { exportPatientMemory } from "@/lib/memory";

// Patient's own memory download. There is no patient id parameter: the space
// always comes from the signed-in patient's session row.
export const GET = withApi("/api/patient/memory/export", async (_request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;

  const records = await getRecordSet(result.patient.id);
  const payload = await exportPatientMemory(result.patient.id, result.patient.name, records);
  if (!payload) return apiError("MEMORY_UNAVAILABLE", 503);

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="carethread-memory-${result.patient.id}.json"`,
      "cache-control": "no-store"
    }
  });
});
