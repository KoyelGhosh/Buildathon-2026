import { NextResponse } from "next/server";
import {
  apiError,
  auditLog,
  parseIdParam,
  requireApiPatient,
  withApi
} from "@/lib/api-helpers";
import { getDoctorById } from "@/lib/repositories/doctors";
import { setConsent } from "@/lib/repositories/patients";

// Patients can revoke a doctor's access at any time; already-recorded data
// stays in the record. Effective immediately for new reads.
export const DELETE = withApi<{ doctorId: string }>(
  "/api/patient/consents/[doctorId]",
  async (_request, context, log) => {
    const result = await requireApiPatient(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.doctorId);
    if (parsedId.error) return parsedId.error;

    if (!(await getDoctorById(parsedId.id))) return apiError("NOT_FOUND", 404);

    await setConsent(result.patient.id, parsedId.id, false);
    auditLog("consent_update", {
      requestId: log.requestId,
      doctorId: parsedId.id,
      patientId: result.patient.id,
      granted: false
    });
    return NextResponse.json({ granted: false });
  }
);
