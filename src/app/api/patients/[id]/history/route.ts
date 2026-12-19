import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config/load";
import {
  apiError,
  auditLog,
  parseIdParam,
  requireApiConsent,
  requireApiHospital,
  withApi
} from "@/lib/api-helpers";
import { forgetPatientMemory } from "@/lib/memory";
import { deletePatientHistory } from "@/lib/repositories/clinical";
import { getPatient } from "@/lib/repositories/patients";

export const DELETE = withApi<{ id: string }>(
  "/api/patients/[id]/history",
  async (_request, context, log) => {
    const result = await requireApiHospital(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);
    const denied = await requireApiConsent(result.hospital.hospitalId, parsedId.id);
    if (denied) return denied;

    const config = getConfig();
    await deletePatientHistory(parsedId.id);
    const forgotten = await forgetPatientMemory(parsedId.id);
    const memoryErased = forgotten.status === "erased";
    auditLog("patient_history_delete", {
      requestId: log.requestId,
      doctorId: result.hospital.doctorId,
      hospitalId: result.hospital.hospitalId,
      patientId: parsedId.id
    });
    return NextResponse.json({
      deleted: true,
      memoryErased,
      memoryStatus: memoryErased
        ? config.common.status.memoryUpdated
        : config.common.status.memoryUnavailable
    });
  }
);
