import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config/load";
import {
  apiError,
  readJsonBody,
  requireApiPatient,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { rememberVisit } from "@/lib/memory";
import { createVisit, getVisitsPage } from "@/lib/repositories/clinical";
import { getDoctorById } from "@/lib/repositories/doctors";
import { paginationSchema, visitInputSchema } from "@/lib/validation";

export const GET = withApi("/api/patient/visits", async (request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;

  const query = Object.fromEntries(new URL(request.url).searchParams.entries());
  const parsed = paginationSchema.safeParse(query);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const { limit, offset } = parsed.data;
  const { visits, total } = await getVisitsPage(result.patient.id, limit, offset);
  return NextResponse.json({
    visits,
    pagination: { limit, offset, total, hasMore: offset + visits.length < total }
  });
});

// The patient enters their own visit directly (v5: no approval workflow).
export const POST = withApi("/api/patient/visits", async (request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;
  const patient = result.patient;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = visitInputSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const doctor = await getDoctorById(parsed.data.doctorId);
  if (!doctor || !doctor.approved) {
    return apiError("VALIDATION_FAILED", 400, {
      doctorId: "Choose an approved doctor."
    });
  }

  const created = await createVisit({
    patientId: patient.id,
    doctorId: doctor.id,
    hospitalName: parsed.data.hospitalName,
    date: parsed.data.date,
    reason: parsed.data.reason,
    diagnosis: parsed.data.diagnosis,
    medicine: parsed.data.medicine ?? null,
    allergies: parsed.data.allergies,
    test: parsed.data.test ?? null
  });

  const config = getConfig();
  let memoryStatus: string;
  try {
    const remembered = await rememberVisit({
      patientId: patient.id,
      patientName: patient.name,
      visit: created.visit,
      medicines: created.medicine ? [created.medicine] : [],
      allergies: created.allergies,
      tests: created.test ? [created.test] : []
    });
    memoryStatus =
      remembered.status === "saved"
        ? config.common.status.memoryUpdating
        : remembered.status === "unavailable"
          ? config.common.status.memoryUnavailable
          : config.common.status.demoMemory;
  } catch {
    memoryStatus = config.common.status.memoryUnavailable;
    console.warn(
      JSON.stringify({
        type: "memory_error",
        op: "remember_visit",
        patientId: patient.id,
        requestId: log.requestId
      })
    );
  }

  return NextResponse.json({ ...created, memoryStatus }, { status: 201 });
});
