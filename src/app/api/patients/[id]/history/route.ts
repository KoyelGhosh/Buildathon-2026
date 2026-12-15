import { NextResponse } from "next/server";
import {
  apiError,
  auditLog,
  parseIdParam,
  requireApiConsent,
  requireApiDoctor,
  withApi
} from "@/lib/api-helpers";
import { deletePatientHistory } from "@/lib/repositories/clinical";
import { getPatient } from "@/lib/repositories/patients";

export const DELETE = withApi<{ id: string }>(
  "/api/patients/[id]/history",
  async (_request, context, log) => {
    const result = await requireApiDoctor(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);
    const denied = await requireApiConsent(result.doctor, parsedId.id);
    if (denied) return denied;

    await deletePatientHistory(parsedId.id);
    auditLog("patient_history_delete", {
      requestId: log.requestId,
      doctorId: result.doctor.id,
      hospitalId: result.doctor.hospitalId,
      patientId: parsedId.id
    });
    return NextResponse.json({ deleted: true });
  }
);
