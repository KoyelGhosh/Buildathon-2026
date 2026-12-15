import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiConsent,
  requireApiHospital,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import {
  createApprovalRequest,
  DuplicateApprovalRequestError
} from "@/lib/repositories/approvals";
import { getVisitsPage } from "@/lib/repositories/clinical";
import { getDoctorById } from "@/lib/repositories/doctors";
import { getPatient } from "@/lib/repositories/patients";
import { paginationSchema, visitInputSchema } from "@/lib/validation";

export const GET = withApi<{ id: string }>(
  "/api/patients/[id]/visits",
  async (request, context, log) => {
    const result = await requireApiHospital(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);
    const denied = await requireApiConsent(result.hospital.hospitalId, parsedId.id);
    if (denied) return denied;

    const query = Object.fromEntries(new URL(request.url).searchParams.entries());
    const parsed = paginationSchema.safeParse(query);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const { limit, offset } = parsed.data;
    const { visits, total } = await getVisitsPage(parsedId.id, limit, offset);
    return NextResponse.json({
      visits,
      pagination: { limit, offset, total, hasMore: offset + visits.length < total }
    });
  }
);

/**
 * Phase 4: a hospital submit is a pending `record` approval request, never a
 * visit. Nothing is inserted until the patient approves it. Patient approval
 * also grants consent for the hospital if it was missing.
 */
export const POST = withApi<{ id: string }>(
  "/api/patients/[id]/visits",
  async (request, context, log) => {
    const result = await requireApiHospital(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = visitInputSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    // The attending doctor is attribution only, and must be a directory doctor
    // of the submitting hospital.
    const doctor = await getDoctorById(parsed.data.doctorId);
    if (!doctor || doctor.hospitalId !== result.hospital.hospitalId) {
      return apiError("VALIDATION_FAILED", 400, {
        doctorId: "Choose an attending doctor from this hospital's directory."
      });
    }

    try {
      const approval = await createApprovalRequest({
        patientId: parsedId.id,
        hospitalId: result.hospital.hospitalId,
        doctorId: doctor.id,
        kind: "record",
        payload: parsed.data
      });
      return NextResponse.json(
        { requestId: approval.id, status: approval.status },
        { status: 201 }
      );
    } catch (error) {
      if (error instanceof DuplicateApprovalRequestError) {
        return apiError("CONFLICT", 409, {
          form: "A visit for this patient is already waiting for patient approval."
        });
      }
      throw error;
    }
  }
);
