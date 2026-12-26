import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config/load";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiPatient,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { forgetVisit } from "@/lib/memory";
import { syncVisitMemory } from "@/lib/memory-sync";
import {
  deleteVisit,
  getVisitById,
  updateVisit
} from "@/lib/repositories/clinical";
import { getDoctorById } from "@/lib/repositories/doctors";
import { visitPatchSchema } from "@/lib/validation";

// The patient owns their whole record: only their own visits can be edited or
// deleted, and only the patient can do it.
export const PATCH = withApi<{ id: string }>(
  "/api/patient/visits/[id]",
  async (request, context, log) => {
    const result = await requireApiPatient(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const existing = await getVisitById(parsedId.id);
    if (!existing || existing.patientId !== result.patient.id) {
      return apiError("NOT_FOUND", 404);
    }

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = visitPatchSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    if (parsed.data.doctorId) {
      const doctor = await getDoctorById(parsed.data.doctorId);
      if (!doctor || !doctor.approved) {
        return apiError("VALIDATION_FAILED", 400, {
          doctorId: "Choose an approved doctor."
        });
      }
    }

    const config = getConfig();
    const visit = await updateVisit(existing.id, parsed.data);
    if (!visit) return apiError("NOT_FOUND", 404);
    const synced = await syncVisitMemory(visit.patientId, visit.id);
    const memoryStatus =
      synced.status === "saved"
        ? config.common.status.memoryUpdated
        : synced.status === "unavailable"
          ? config.common.status.memoryUnavailable
          : config.common.status.demoMemory;
    return NextResponse.json({ ...visit, memoryStatus });
  }
);

export const DELETE = withApi<{ id: string }>(
  "/api/patient/visits/[id]",
  async (_request, context, log) => {
    const result = await requireApiPatient(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const visit = await getVisitById(parsedId.id);
    if (!visit || visit.patientId !== result.patient.id) {
      return apiError("NOT_FOUND", 404);
    }

    const config = getConfig();
    const deleted = await deleteVisit(visit.id);
    if (!deleted) return apiError("NOT_FOUND", 404);
    const forgotten = await forgetVisit(visit.patientId, visit.id);
    const memoryStatus =
      forgotten.status === "deleted"
        ? config.common.status.memoryUpdated
        : forgotten.status === "unavailable"
          ? config.common.status.memoryUnavailable
          : config.common.status.demoMemory;
    return NextResponse.json({ deleted: true, memoryStatus });
  }
);
