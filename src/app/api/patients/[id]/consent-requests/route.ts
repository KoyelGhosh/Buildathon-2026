import { NextResponse } from "next/server";
import {
  apiError,
  parseIdParam,
  requireApiHospital,
  withApi
} from "@/lib/api-helpers";
import {
  createApprovalRequest,
  DuplicateApprovalRequestError
} from "@/lib/repositories/approvals";
import { getConsent, getPatient } from "@/lib/repositories/patients";

/**
 * Phase 4: a hospital without consent asks the patient for access. Consent is
 * only written when the patient approves the request.
 */
export const POST = withApi<{ id: string }>(
  "/api/patients/[id]/consent-requests",
  async (_request, context, log) => {
    const result = await requireApiHospital(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);

    if (await getConsent(parsedId.id, result.hospital.hospitalId)) {
      return apiError("CONFLICT", 409, {
        form: "This hospital already holds consent for the patient."
      });
    }

    try {
      const approval = await createApprovalRequest({
        patientId: parsedId.id,
        hospitalId: result.hospital.hospitalId,
        doctorId: result.hospital.doctorId,
        kind: "access"
      });
      return NextResponse.json(
        { requestId: approval.id, status: approval.status },
        { status: 201 }
      );
    } catch (error) {
      if (error instanceof DuplicateApprovalRequestError) {
        return apiError("CONFLICT", 409, {
          form: "An access request is already waiting for patient approval."
        });
      }
      throw error;
    }
  }
);
