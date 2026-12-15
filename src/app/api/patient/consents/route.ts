import { NextResponse } from "next/server";
import { requireApiPatient, withApi } from "@/lib/api-helpers";
import { listGrantedHospitals } from "@/lib/repositories/patients";

// Hospitals that currently hold this patient's consent.
export const GET = withApi("/api/patient/consents", async (_request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;
  return NextResponse.json({
    hospitals: await listGrantedHospitals(result.patient.id)
  });
});
