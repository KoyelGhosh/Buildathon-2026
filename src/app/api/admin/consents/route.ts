import { NextResponse } from "next/server";
import {
  apiError,
  auditLog,
  readJsonBody,
  requireApiAdminDoctor,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { getHospitalById } from "@/lib/repositories/doctors";
import { getPatient, setConsent } from "@/lib/repositories/patients";
import { consentSetSchema } from "@/lib/validation";

export const PUT = withApi("/api/admin/consents", async (request, _context, log) => {
  const result = await requireApiAdminDoctor(log);
  if (result.error) return result.error;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = consentSetSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const { patientId, hospitalId, granted } = parsed.data;
  if (!(await getPatient(patientId))) return apiError("NOT_FOUND", 404);
  if (!(await getHospitalById(hospitalId))) return apiError("NOT_FOUND", 404);

  const stored = await setConsent(patientId, hospitalId, granted);
  auditLog("consent_update", {
    requestId: log.requestId,
    doctorId: result.doctor.id,
    hospitalId,
    patientId,
    granted: stored
  });
  return NextResponse.json({ patientId, hospitalId, granted: stored });
});
