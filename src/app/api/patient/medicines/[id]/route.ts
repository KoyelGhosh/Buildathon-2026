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
import { syncVisitMemory } from "@/lib/memory-sync";
import {
  deleteMedicine,
  getMedicineById,
  updateMedicine
} from "@/lib/repositories/clinical";
import { medicinePatchSchema } from "@/lib/validation";

function memoryStatusFor(status: "saved" | "unavailable" | "demo"): string {
  const config = getConfig();
  return status === "saved"
    ? config.common.status.memoryUpdated
    : status === "unavailable"
      ? config.common.status.memoryUnavailable
      : config.common.status.demoMemory;
}

export const PATCH = withApi<{ id: string }>(
  "/api/patient/medicines/[id]",
  async (request, context, log) => {
    const result = await requireApiPatient(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const medicine = await getMedicineById(parsedId.id);
    if (!medicine || medicine.patientId !== result.patient.id) {
      return apiError("NOT_FOUND", 404);
    }

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = medicinePatchSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const updated = await updateMedicine(medicine.id, parsed.data);
    if (!updated) return apiError("NOT_FOUND", 404);
    const synced = await syncVisitMemory(updated.patientId, updated.visitId);
    return NextResponse.json({ ...updated, memoryStatus: memoryStatusFor(synced.status) });
  }
);

export const DELETE = withApi<{ id: string }>(
  "/api/patient/medicines/[id]",
  async (_request, context, log) => {
    const result = await requireApiPatient(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const medicine = await getMedicineById(parsedId.id);
    if (!medicine || medicine.patientId !== result.patient.id) {
      return apiError("NOT_FOUND", 404);
    }

    const deleted = await deleteMedicine(medicine.id);
    if (!deleted) return apiError("NOT_FOUND", 404);
    const synced = await syncVisitMemory(medicine.patientId, medicine.visitId);
    return NextResponse.json({
      deleted: true,
      memoryStatus: memoryStatusFor(synced.status)
    });
  }
);
