import { NextResponse } from "next/server";
import {
  apiError,
  auditLog,
  readJsonBody,
  requireApiPatient,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { getDoctorById } from "@/lib/repositories/doctors";
import { listGrantedDoctors, setConsent } from "@/lib/repositories/patients";
import { patientDoctorConsentSchema } from "@/lib/validation";

// Doctors who currently hold this patient's consent.
export const GET = withApi("/api/patient/consents", async (_request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;
  return NextResponse.json({
    doctors: await listGrantedDoctors(result.patient.id)
  });
});

// Grant or revoke a doctor's access to this patient's record.
export const PUT = withApi("/api/patient/consents", async (request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = patientDoctorConsentSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const doctor = await getDoctorById(parsed.data.doctorId);
  if (!doctor) {
    return apiError("VALIDATION_FAILED", 400, { doctorId: "Unknown doctor." });
  }
  if (parsed.data.granted && !doctor.approved) {
    return apiError("VALIDATION_FAILED", 400, {
      doctorId: "Choose an approved doctor."
    });
  }

  const granted = await setConsent(result.patient.id, doctor.id, parsed.data.granted);
  auditLog("consent_update", {
    requestId: log.requestId,
    doctorId: doctor.id,
    patientId: result.patient.id,
    granted
  });
  return NextResponse.json({ doctorId: doctor.id, granted });
});
