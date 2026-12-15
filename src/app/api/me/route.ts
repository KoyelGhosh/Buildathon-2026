import { NextResponse } from "next/server";
import { requireApiDoctor } from "@/lib/api-helpers";

export async function GET() {
  const result = await requireApiDoctor();
  if (result.error) return result.error;
  return NextResponse.json({
    doctor: { id: result.doctor.id, name: result.doctor.name, email: result.doctor.email },
    hospital: result.doctor.hospital
  });
}
