import { NextResponse } from "next/server";
import { computeAlerts } from "@/lib/alerts";
import {
  apiError,
  parseIdParam,
  readJsonBody,
  requireApiConsent,
  requireApiHospital,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getHospitalNames } from "@/lib/repositories/doctors";
import { getPatient } from "@/lib/repositories/patients";
import { checkInputSchema } from "@/lib/validation";
import { buildFactLines } from "@/lib/visit-facts";

export const POST = withApi<{ id: string }>(
  "/api/patients/[id]/check",
  async (request, context, log) => {
    const result = await requireApiHospital(log);
    if (result.error) return result.error;

    const raw = await context.params;
    const parsedId = parseIdParam(raw.id);
    if (parsedId.error) return parsedId.error;

    if (!(await getPatient(parsedId.id))) return apiError("NOT_FOUND", 404);
    const denied = await requireApiConsent(result.hospital.hospitalId, parsedId.id);
    if (denied) return denied;

    const body = await readJsonBody(request);
    if (body.error) return body.error;
    const parsed = checkInputSchema.safeParse(body.data);
    if (!parsed.success) {
      return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
    }

    const date = parsed.data.date ?? new Date().toISOString().slice(0, 10);
    const [records, hospitalNames] = await Promise.all([
      getRecordSet(parsedId.id),
      getHospitalNames()
    ]);
    const medicine = parsed.data.medicine ?? null;
    const test = parsed.data.test ?? "";
    const allergy = parsed.data.allergy ?? "";

    const alerts = computeAlerts(
      {
        date,
        medicineNames: medicine?.name ? [medicine.name] : [],
        testNames: test ? [test] : [],
        allergies: records.allergies,
        priorTests: records.tests
      },
      hospitalNames
    );

    const factPreview = buildFactLines({
      date,
      hospitalName: result.hospital.hospital.name,
      reason: "",
      diagnosis: "",
      allergy,
      medicineName: medicine?.name ?? "",
      medicineDose: medicine?.dose ?? "",
      medicineStatus: medicine?.status ?? "",
      testName: test
    });

    return NextResponse.json({ alerts, factPreview });
  }
);
