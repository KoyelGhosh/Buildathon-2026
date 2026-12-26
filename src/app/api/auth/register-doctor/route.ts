import { NextResponse } from "next/server";
import { apiError, readJsonBody, withApi, zodFields } from "@/lib/api-helpers";
import { createDoctorAccount, getDoctorByEmail } from "@/lib/repositories/doctors";
import { hashPassword } from "@/lib/server/password-hash";
import { doctorRegisterSchema } from "@/lib/validation";

// Public doctor self-registration. The account starts unapproved and appears in
// the admin approval queue; the doctor can sign in but lands on /pending.
export const POST = withApi("/api/auth/register-doctor", async (request) => {
  const body = await readJsonBody(request);
  if (body.error) return body.error;

  const parsed = doctorRegisterSchema.safeParse(body.data);
  if (!parsed.success) {
    return apiError("VALIDATION_FAILED", 400, zodFields(parsed.error));
  }

  const email = parsed.data.email.trim().toLowerCase();
  if (await getDoctorByEmail(email)) {
    return apiError("CONFLICT", 409, {
      email: "A doctor account with this email already exists."
    });
  }

  try {
    const doctor = await createDoctorAccount({
      name: parsed.data.name,
      email,
      department: parsed.data.department,
      passwordHash: hashPassword(parsed.data.password)
    });
    return NextResponse.json(
      {
        id: doctor.id,
        name: doctor.name,
        email: doctor.email,
        department: doctor.department,
        role: doctor.role,
        approved: doctor.approved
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
        email: "A doctor account with this email already exists."
      });
    }
    throw error;
  }
});
