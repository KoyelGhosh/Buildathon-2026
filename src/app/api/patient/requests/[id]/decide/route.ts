import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config/load";
import {
  apiError,
  auditLog,
  parseIdParam,
  readJsonBody,
  requireApiPatient,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import {
  claimRequest,
  getApprovalRequest,
  rejectRequest,
  revertClaim
} from "@/lib/repositories/approvals";
import { rememberVisit } from "@/lib/memory";
import { createVisit } from "@/lib/repositories/clinical";
import { getDoctorById, getHospitalName } from "@/lib/repositories/doctors";
import { getConsent, setConsent } from "@/lib/repositories/patients";
import { approvalDecisionSchema, visitInputSchema } from "@/lib/validation";

/**
 * Phase 4 decision endpoint. Only the request's own patient can decide:
 * - access approved  → consent granted for the hospital.
 * - record approved  → the stored visit payload is executed through the normal
 *                      visit creation path (and consent is granted if missing).
 * - reject           → nothing is inserted or granted.
 */
export const POST = withApi<{ id: string }>(
  "/api/patient/requests/[id]/decide",
  async (request, context, log) => {
    const result = await requireApiPatient(log);
    if (result.error) return result.error;
    const patient = result.patient;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = approvalDecisionSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const approval = await getApprovalRequest(parsedId.id);
    if (!approval || approval.patientId !== patient.id) {
      return apiError("NOT_FOUND", 404);
    }
    if (approval.status !== "pending") {
      return apiError("CONFLICT", 409, {
        form: "This request has already been decided."
      });
    }

    if (parsed.data.decision === "reject") {
      const rejected = await rejectRequest(parsedId.id, patient.id);
      if (!rejected) {
        return apiError("CONFLICT", 409, { form: "This request has already been decided." });
      }
      auditLog("approval_decision", {
        requestId: log.requestId,
        hospitalId: rejected.hospitalId,
        patientId: patient.id,
        requestKind: rejected.kind,
        decision: "reject"
      });
      return NextResponse.json({ status: rejected.status });
    }

    // Claim first so a request can never be executed twice.
    const claimed = await claimRequest(parsedId.id, patient.id);
    if (!claimed) {
      return apiError("CONFLICT", 409, { form: "This request has already been decided." });
    }

    let created: Awaited<ReturnType<typeof createVisit>> | null = null;
    try {
      if (claimed.kind === "record") {
        const visitPayload = visitInputSchema.safeParse(claimed.payload);
        if (!visitPayload.success) {
          await revertClaim(claimed.id);
          return apiError("VALIDATION_FAILED", 400, {
            form: "This request's visit details are no longer valid."
          });
        }
        const doctor = await getDoctorById(visitPayload.data.doctorId);
        if (!doctor || doctor.hospitalId !== claimed.hospitalId) {
          await revertClaim(claimed.id);
          return apiError("CONFLICT", 409, {
            form: "The attending doctor is no longer in this hospital's directory."
          });
        }
        created = await createVisit({
          ...visitPayload.data,
          patientId: patient.id,
          hospitalId: claimed.hospitalId,
          doctorId: doctor.id
        });
      }

      if (!(await getConsent(patient.id, claimed.hospitalId))) {
        await setConsent(patient.id, claimed.hospitalId, true);
      }
    } catch (error) {
      await revertClaim(claimed.id).catch(() => undefined);
      throw error;
    }

    const config = getConfig();
    let memoryStatus: string | undefined;
    if (created) {
      try {
        const hospitalName = await getHospitalName(claimed.hospitalId);
        const remembered = await rememberVisit({
          patientId: patient.id,
          patientName: patient.name,
          hospitalName,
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
            requestId: null
          })
        );
      }
    }

    auditLog("approval_decision", {
      requestId: log.requestId,
      hospitalId: claimed.hospitalId,
      patientId: patient.id,
      requestKind: claimed.kind,
      decision: "approve"
    });
    return NextResponse.json({
      status: "approved",
      kind: claimed.kind,
      ...(memoryStatus ? { memoryStatus } : {})
    });
  }
);
