import { NextResponse } from "next/server";
import { computeAlerts } from "@/lib/alerts";
import {
  apiError,
  readJsonBody,
  requireApiPatient,
  withApi,
  zodFields
} from "@/lib/api-helpers";
import { hospitalForDate, hospitalForTest } from "@/lib/hospital";
import { getRecordSet } from "@/lib/repositories/clinical";
import { checkInputSchema } from "@/lib/validation";
import { buildFactLines } from "@/lib/visit-facts";

export const POST = withApi("/api/patient/check", async (request, _context, log) => {
  const result = await requireApiPatient(log);
  if (result.error) return result.error;

  const body = await readJsonBody(request);
  if (body.error) return body.error;
  const parsed = checkInputSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const date = parsed.data.date ?? new Date().toISOString().slice(0, 10);
  const records = await getRecordSet(result.patient.id);
  const medicine = parsed.data.medicine ?? null;
  const test = parsed.data.test ?? "";
  const allergy = parsed.data.allergy ?? "";

  const alerts = computeAlerts({
    date,
    medicineNames: medicine?.name ? [medicine.name] : [],
    testNames: test ? [test] : [],
    allergies: records.allergies.map((item) => ({
      ...item,
      hospitalName: hospitalForDate(records.visits, item.recordedAt)
    })),
    priorTests: records.tests.map((item) => ({
      ...item,
      hospitalName: hospitalForTest(records.visits, item)
    }))
  });

  const factPreview = buildFactLines({
    date,
    hospitalName: parsed.data.hospitalName?.trim() || "unknown hospital",
    reason: "",
    diagnosis: "",
    allergy,
    medicineName: medicine?.name ?? "",
    medicineDose: medicine?.dose ?? "",
    medicineStatus: medicine?.status ?? "",
    testName: test
  });

  return NextResponse.json({ alerts, factPreview });
});
