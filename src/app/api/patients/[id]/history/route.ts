import { NextResponse } from "next/server";
import {
  apiError,
  auditLog,
  parseIdParam,
  requireApiConsent,
  requireApiHospital,
  withApi
} from "@/lib/api-helpers";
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

    await deletePatientHistory(parsedId.id);
    auditLog("patient_history_delete", {
      requestId: log.requestId,
      doctorId: result.hospital.doctorId,
      hospitalId: result.hospital.hospitalId,
      patientId: parsedId.id
    });
    return NextResponse.json({ deleted: true });
  }
);
