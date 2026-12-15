import { NextResponse } from "next/server";
import {
  apiError,
  auditLog,
  parseIdParam,
  requireApiPatient,
  withApi
} from "@/lib/api-helpers";
import { getHospitalById } from "@/lib/repositories/doctors";
import { setConsent } from "@/lib/repositories/patients";

// Phase 4: patients can revoke consent at any time; already-approved records
// stay in the record. Effective immediately for new reads and writes.
export const DELETE = withApi<{ hospitalId: string }>(
  "/api/patient/consents/[hospitalId]",
  async (_request, context, log) => {
    const result = await requireApiPatient(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.hospitalId);
    if (parsedId.error) return parsedId.error;

    if (!(await getHospitalById(parsedId.id))) return apiError("NOT_FOUND", 404);

    await setConsent(result.patient.id, parsedId.id, false);
    auditLog("consent_update", {
      requestId: log.requestId,
      hospitalId: parsedId.id,
      patientId: result.patient.id,
      granted: false
    });
    return NextResponse.json({ granted: false });
  }
);
