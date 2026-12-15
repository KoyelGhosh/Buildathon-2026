import { NextResponse } from "next/server";
import { requireApiDoctor } from "@/lib/api-helpers";
import { listPatientsForHospital } from "@/lib/repositories/patients";

export async function GET() {
  const result = await requireApiDoctor();
  if (result.error) return result.error;
  return NextResponse.json({
    patients: await listPatientsForHospital(result.doctor.hospitalId)
  });
}
