import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config/load";
import {
  auditLog,
  requireApiPatient,
  withApi
} from "@/lib/api-helpers";
import { forgetPatientMemory } from "@/lib/memory";
import { deletePatientHistory } from "@/lib/repositories/clinical";

// "Forget me": the patient erases their own Postgres history and memory space.
export const DELETE = withApi("/api/patient/history", async (_request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;

  const config = getConfig();
  await deletePatientHistory(result.patient.id);
  const forgotten = await forgetPatientMemory(result.patient.id);
  const memoryErased = forgotten.status === "erased";
  auditLog("patient_history_delete", {
    requestId: log.requestId,
    patientId: result.patient.id
  });
  return NextResponse.json({
    deleted: true,
    memoryErased,
    memoryStatus: memoryErased
      ? config.common.status.memoryUpdated
      : config.common.status.memoryUnavailable
  });
});
