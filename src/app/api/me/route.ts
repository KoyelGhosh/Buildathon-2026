import { NextResponse } from "next/server";
import { requireApiDoctor, withApi } from "@/lib/api-helpers";

export const GET = withApi("/api/me", async (_request, _context, log) => {
  const result = await requireApiDoctor(log);
  if (result.error) return result.error;
  return NextResponse.json({
    doctor: { id: result.doctor.id, name: result.doctor.name, email: result.doctor.email },
    hospital: result.doctor.hospital
  });
});
