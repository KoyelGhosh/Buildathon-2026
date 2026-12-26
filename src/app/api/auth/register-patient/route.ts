import { NextResponse } from "next/server";
import { apiError, readJsonBody, withApi, zodFields } from "@/lib/api-helpers";
import { createPatientAccount, getPatientByEmail } from "@/lib/repositories/patients";
import { hashPassword } from "@/lib/server/password-hash";
import { patientRegisterSchema } from "@/lib/validation";

// Public patient self-registration. The account can sign in right away with
// the same email and password.
export const POST = withApi("/api/auth/register-patient", async (request) => {
  const body = await readJsonBody(request);
  if (body.error) return body.error;

  const parsed = patientRegisterSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const email = parsed.data.email.trim().toLowerCase();
  if (await getPatientByEmail(email)) {
    return apiError("CONFLICT", 409, {
      email: "A patient account with this email already exists."
    });
  }

  try {
    const patient = await createPatientAccount({
      name: parsed.data.name,
      email,
      passwordHash: hashPassword(parsed.data.password)
    });
    return NextResponse.json(
      { id: patient.id, name: patient.name, email: patient.email },
      { status: 201 }
    );
  } catch (error) {
    // Lost the race against a concurrent registration for the same email.
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      String((error as { code?: unknown }).code) === "23505"
    ) {
      return apiError("CONFLICT", 409, {
        email: "A patient account with this email already exists."
      });
    }
    throw error;
  }
});
