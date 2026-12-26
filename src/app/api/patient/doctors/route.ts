import { NextResponse } from "next/server";
import { requireApiPatient, withApi } from "@/lib/api-helpers";
import { getDoctorsForPicker } from "@/lib/repositories/doctors";

// Approved doctors a patient can grant access to.
export const GET = withApi("/api/patient/doctors", async (_request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;
  return NextResponse.json({ doctors: await getDoctorsForPicker() });
});
