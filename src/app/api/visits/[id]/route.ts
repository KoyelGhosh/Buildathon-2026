import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config/load";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiConsent,
  requireApiHospital,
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
import type { Visit } from "@/lib/config/types";
import { visitPatchSchema } from "@/lib/validation";

type OwnVisit = { visit: Visit; error?: never } | { visit?: never; error: NextResponse };

async function loadOwnVisit(id: string, hospitalId: string): Promise<OwnVisit> {
  const visit = await getVisitById(id);
  if (!visit) return { error: apiError("NOT_FOUND", 404) };
  if (visit.hospitalId !== hospitalId) {
    return {
      error: apiError("FORBIDDEN", 403, {
        form: "Only the hospital that created this visit can edit or delete it."
      })
    };
  }
  return { visit };
}

// Phase 4: only a visit's creator hospital may edit or delete it.
export const PATCH = withApi<{ id: string }>("/api/visits/[id]", async (request, context, log) => {
  const result = await requireApiHospital(log);
  if (result.error) return result.error;

  const raw = await context.params;
  const parsedId = parseIdParam(raw.id);
  if (parsedId.error) return parsedId.error;

  const loaded = await loadOwnVisit(parsedId.id, result.hospital.hospitalId);
  if (loaded.error) return loaded.error;

  const denied = await requireApiConsent(result.hospital.hospitalId, loaded.visit.patientId);
  if (denied) return denied;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = visitPatchSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  if (parsed.data.doctorId) {
    const doctor = await getDoctorById(parsed.data.doctorId);
    if (!doctor || doctor.hospitalId !== result.hospital.hospitalId) {
      return apiError("VALIDATION_FAILED", 400, {
        doctorId: "Choose an attending doctor from this hospital's directory."
      });
    }
  }

  const config = getConfig();
  const visit = await updateVisit(parsedId.id, parsed.data);
  if (!visit) return apiError("NOT_FOUND", 404);
  const synced = await syncVisitMemory(visit.patientId, visit.id);
  const memoryStatus =
    synced.status === "saved"
      ? config.common.status.memoryUpdated
      : synced.status === "unavailable"
        ? config.common.status.memoryUnavailable
        : config.common.status.demoMemory;
  return NextResponse.json({ ...visit, memoryStatus });
});

export const DELETE = withApi<{ id: string }>("/api/visits/[id]", async (_request, context, log) => {
  const result = await requireApiHospital(log);
  if (result.error) return result.error;

  const raw = await context.params;
  const parsedId = parseIdParam(raw.id);
  if (parsedId.error) return parsedId.error;

  const loaded = await loadOwnVisit(parsedId.id, result.hospital.hospitalId);
  if (loaded.error) return loaded.error;

  const denied = await requireApiConsent(result.hospital.hospitalId, loaded.visit.patientId);
  if (denied) return denied;

  const config = getConfig();
  const deleted = await deleteVisit(parsedId.id);
  if (!deleted) return apiError("NOT_FOUND", 404);
  const forgotten = await forgetVisit(loaded.visit.patientId, parsedId.id);
  const memoryStatus =
    forgotten.status === "deleted"
      ? config.common.status.memoryUpdated
      : forgotten.status === "unavailable"
        ? config.common.status.memoryUnavailable
        : config.common.status.demoMemory;
  return NextResponse.json({ deleted: true, memoryStatus });
});
