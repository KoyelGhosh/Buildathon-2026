import { z } from "zod";

function isRealCalendarDate(value: string): boolean {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.")
  .refine(isRealCalendarDate, "Enter a real calendar date.");

const id = z
  .string()
  .trim()
  .min(1, "Required.")
  .max(80, "Too long.")
  .regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, "Invalid id.");

export const idSchema = id;

export const paginationSchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0)
  })
  .strict();

export const visitInputSchema = z
  .object({
    doctorId: id,
    date,
    reason: z.string().trim().min(1).max(200),
    diagnosis: z.string().trim().min(1).max(200),
    medicine: z
      .object({
        name: z.string().trim().min(1).max(120),
        dose: z.string().trim().max(120),
        status: z.enum(["active", "stopped"])
      })
      .strict()
      .nullable()
      .optional(),
    allergies: z.array(z.string().trim().min(1).max(120)).max(20).default([]),
    test: z
      .object({
        name: z.string().trim().min(1).max(120),
        result: z.string().trim().max(200).optional()
      })
      .strict()
      .nullable()
      .optional()
  })
  .strict();

export const visitPatchSchema = z
  .object({
    date: date.optional(),
    reason: z.string().trim().min(1).max(200).optional(),
    diagnosis: z.string().trim().min(1).max(200).optional(),
    doctorId: id.optional()
  })
  .strict()
  .refine(
    (value) =>
      value.date !== undefined ||
      value.reason !== undefined ||
      value.diagnosis !== undefined ||
      value.doctorId !== undefined,
    { message: "Provide at least one field to update.", path: ["form"] }
  );

export const checkInputSchema = z
  .object({
    date: date.optional(),
    medicine: z
      .object({
        name: z.string().trim().min(1).max(120),
        dose: z.string().trim().max(120),
        status: z.enum(["active", "stopped"])
      })
      .strict()
      .nullable()
      .optional(),
    allergy: z.string().trim().max(120).optional(),
    test: z.string().trim().max(120).optional()
  })
  .strict();

export const summaryInputSchema = z
  .object({
    reason: z.string().trim().min(1).max(200)
  })
  .strict();

export const memoryInputSchema = z
  .object({
    question: z.string().trim().min(1).max(500)
  })
  .strict();

export const hospitalApproveSchema = z
  .object({
    name: z.string().trim().min(2).max(120)
  })
  .strict();

export const hospitalRegisterSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z
      .string()
      .trim()
      .min(3)
      .max(254)
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email."),
    password: z.string().min(8, "Use at least 8 characters.").max(128)
  })
  .strict();

export const approvalDecisionSchema = z
  .object({
    decision: z.enum(["approve", "reject"])
  })
  .strict();

export const patientProfilePatchSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    age: z.number().int().min(0).max(150).optional(),
    sex: z.string().trim().min(1).max(40).optional(),
    summary: z.string().trim().max(500).optional()
  })
  .strict()
  .refine(
    (value) =>
      value.name !== undefined ||
      value.age !== undefined ||
      value.sex !== undefined ||
      value.summary !== undefined,
    { message: "Provide at least one field to update.", path: ["form"] }
  );

export const hospitalPatchSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    code: id.optional(),
    approved: z.boolean().optional()
  })
  .strict()
  .refine((value) => value.name !== undefined || value.code !== undefined || value.approved !== undefined, {
    message: "Provide at least one field to update.",
    path: ["form"]
  });

export const doctorRoleSchema = z.enum(["doctor", "admin"]);

export const doctorCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    email: z
      .string()
      .trim()
      .min(3)
      .max(254)
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email."),
    hospitalId: id,
    department: z.string().trim().min(1).max(120),
    role: doctorRoleSchema.optional()
  })
  .strict();

export const hospitalDoctorCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    email: z
      .string()
      .trim()
      .min(3)
      .max(254)
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email."),
    department: z.string().trim().min(1).max(120)
  })
  .strict();

export const doctorPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    email: z
      .string()
      .trim()
      .min(3)
      .max(254)
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email.")
      .optional(),
    hospitalId: id.optional(),
    department: z.string().trim().min(1).max(120).optional(),
    role: doctorRoleSchema.optional()
  })
  .strict()
  .refine(
    (value) =>
      value.name !== undefined ||
      value.email !== undefined ||
      value.hospitalId !== undefined ||
      value.department !== undefined ||
      value.role !== undefined,
    { message: "Provide at least one field to update.", path: ["form"] }
  );

export const patientCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    age: z.number().int().min(0).max(150),
    sex: z.string().trim().min(1).max(40),
    summary: z.string().trim().max(500).optional(),
    createdAt: date.optional()
  })
  .strict();

export const patientPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    age: z.number().int().min(0).max(150).optional(),
    sex: z.string().trim().min(1).max(40).optional(),
    summary: z.string().trim().max(500).optional()
  })
  .strict()
  .refine(
    (value) =>
      value.name !== undefined ||
      value.age !== undefined ||
      value.sex !== undefined ||
      value.summary !== undefined,
    { message: "Provide at least one field to update.", path: ["form"] }
  );

export const consentSetSchema = z
  .object({
    patientId: id,
    hospitalId: id,
    granted: z.boolean()
  })
  .strict();

export const allergyCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    severity: z.string().trim().max(80).optional(),
    recordedAt: date
  })
  .strict();

export const testStatusSchema = z.enum(["ordered", "completed"]);

export const testCreateSchema = z
  .object({
    visitId: id,
    name: z.string().trim().min(1).max(120),
    date,
    result: z.string().trim().max(200).optional(),
    status: testStatusSchema.optional()
  })
  .strict();

export const testPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    date: date.optional(),
    result: z.string().trim().max(200).optional(),
    status: testStatusSchema.optional()
  })
  .strict()
  .refine(
    (value) =>
      value.name !== undefined ||
      value.date !== undefined ||
      value.result !== undefined ||
      value.status !== undefined,
    { message: "Provide at least one field to update.", path: ["form"] }
  );

export const intentionUpdateSchema = z
  .object({
    id: z.number().int().positive(),
    status: z.enum(["done", "dropped"])
  })
  .strict();

export const medicinePatchSchema = z
  .object({
    status: z.enum(["active", "stopped"]).optional(),
    dose: z.string().trim().min(1).max(120).optional()
  })
  .strict()
  .refine((value) => Boolean(value.status || value.dose), {
    message: "Provide status or dose.",
    path: ["form"]
  });
