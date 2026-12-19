import { NextResponse } from "next/server";
import { requireApiAdmin, withApi } from "@/lib/api-helpers";
import { getHospitals } from "@/lib/repositories/doctors";

// Hospitals are not created here: they self-provision as pending when their
// first doctor signs in with Google (ensureDoctorForGoogleLogin). Admins
// approve/reject/edit them from the dashboard.
export const GET = withApi("/api/admin/hospitals", async () => {
  const result = await requireApiAdmin();
  if (result.error) return result.error;
  return NextResponse.json({ hospitals: await getHospitals() });
});
