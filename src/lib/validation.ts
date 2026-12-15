import { z } from "zod";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.");
const id = z.string().trim().min(1).max(80);

export const idSchema = id;

export const consentInputSchema = z.object({
  granted: z.boolean()
});

export const visitInputSchema = z.object({
  date,
  reason: z.string().trim().min(1).max(200),
  diagnosis: z.string().trim().min(1).max(200),
  medicine: z
    .object({
      name: z.string().trim().min(1).max(120),
      dose: z.string().trim().max(120),
      status: z.enum(["active", "stopped"])
    })
    .nullable()
    .optional(),
  allergies: z.array(z.string().trim().min(1).max(120)).max(20).default([]),
  test: z
    .object({
      name: z.string().trim().min(1).max(120),
      result: z.string().trim().max(200).optional()
    })
    .nullable()
    .optional()
});

export const checkInputSchema = z.object({
  date: date.optional(),
  medicine: z
    .object({
      name: z.string().trim().min(1).max(120),
      dose: z.string().trim().max(120),
      status: z.enum(["active", "stopped"])
    })
    .nullable()
    .optional(),
  allergy: z.string().trim().max(120).optional(),
  test: z.string().trim().max(120).optional()
});

export const summaryInputSchema = z.object({
  reason: z.string().trim().min(1).max(200)
});

export const memoryInputSchema = z.object({
  question: z.string().trim().min(1).max(500)
});

export const medicinePatchSchema = z
  .object({
    status: z.enum(["active", "stopped"]).optional(),
    dose: z.string().trim().min(1).max(120).optional()
  })
  .refine((value) => Boolean(value.status || value.dose), {
    message: "Provide status or dose."
  });
