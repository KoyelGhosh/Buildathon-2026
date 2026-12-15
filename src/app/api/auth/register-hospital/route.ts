import { NextResponse } from "next/server";
import { apiError, readJsonBody, withApi, zodFields } from "@/lib/api-helpers";
import {
  createHospitalAccount,
  getHospitalByEmail
} from "@/lib/repositories/doctors";
import { hashPassword } from "@/lib/server/password-hash";
import { hospitalRegisterSchema } from "@/lib/validation";

// Public hospital self-registration (Phase 4). The account starts unapproved
// and appears in the existing admin approval queue.
export const POST = withApi("/api/auth/register-hospital", async (request) => {
  const body = await readJsonBody(request);
  if (body.error) return body.error;

  const parsed = hospitalRegisterSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const email = parsed.data.email.trim().toLowerCase();
  if (await getHospitalByEmail(email)) {
    return apiError("CONFLICT", 409, {
      email: "A hospital account with this email already exists."
    });
  }

  try {
    const hospital = await createHospitalAccount({
      name: parsed.data.name,
      email,
      passwordHash: hashPassword(parsed.data.password)
    });
    return NextResponse.json(
      {
        id: hospital.id,
        name: hospital.name,
        code: hospital.code,
        approved: hospital.approved
      },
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
        email: "A hospital account with this email already exists."
      });
    }
    throw error;
  }
});
