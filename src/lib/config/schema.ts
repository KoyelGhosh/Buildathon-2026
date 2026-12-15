import { z } from "zod";

const hospitalSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  code: z.string().min(1)
});

const doctorSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
  hospitalId: z.string().min(1),
  department: z.string().min(1),
  role: z.string().min(1)
});

const patientSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  age: z.number().int().nonnegative(),
  sex: z.string().min(1),
  summary: z.string(),
  space: z.string().min(1),
  createdAt: z.string().min(1)
});

const consentSchema = z.object({
  patientId: z.string().min(1),
  hospitalId: z.string().min(1),
  granted: z.boolean()
});

const visitSchema = z.object({
  id: z.string().min(1),
  patientId: z.string().min(1),
  hospitalId: z.string().min(1),
  doctorId: z.string().min(1),
  date: z.string().min(1),
  reason: z.string(),
  diagnosis: z.string(),
  createdAt: z.string().min(1)
});

const medicineSchema = z.object({
  id: z.string().min(1),
  patientId: z.string().min(1),
  visitId: z.string().min(1),
  name: z.string().min(1),
  dose: z.string(),
  status: z.enum(["active", "stopped"]),
  prescribedAt: z.string().min(1),
  hospitalId: z.string().min(1)
});

const allergySchema = z.object({
  id: z.string().min(1),
  patientId: z.string().min(1),
  name: z.string().min(1),
  severity: z.string(),
  recordedAt: z.string().min(1),
  hospitalId: z.string().min(1)
});

const testSchema = z.object({
  id: z.string().min(1),
  patientId: z.string().min(1),
  visitId: z.string().min(1),
  name: z.string().min(1),
  date: z.string().min(1),
  result: z.string(),
  hospitalId: z.string().min(1),
  status: z.string().min(1)
});

export const siteConfigSchema = z.object({
  meta: z.object({
    appName: z.string().min(1),
    titleTemplate: z.string().min(1),
    description: z.string().min(1),
    disclaimer: z.string().min(1)
  }),
  brand: z.object({
    seal: z.string().min(1),
    name: z.string().min(1),
    tagline: z.string().min(1)
  }),
  theme: z.object({
    defaultMode: z.enum(["light", "dark"]),
    storageKey: z.string().min(1),
    lightLabel: z.string().min(1),
    darkLabel: z.string().min(1),
    toggleLightAria: z.string().min(1),
    toggleDarkAria: z.string().min(1)
  }),
  navigation: z.object({
    expandLabel: z.string(),
    collapseLabel: z.string(),
    signedOutLabel: z.string(),
    sessionTitle: z.string(),
    patientSelectLabel: z.string(),
    patientSelectedLabel: z.string(),
    items: z.array(
      z.object({
        id: z.string().min(1),
        index: z.string(),
        label: z.string().min(1),
        href: z.string().optional(),
        hrefTemplate: z.string().optional(),
        patientScoped: z.boolean().optional()
      })
    )
  }),
  footer: z.object({
    copy: z.string(),
    disclaimer: z.string(),
    linksTitle: z.string()
  }),
  common: z.record(z.string(), z.unknown()),
  pages: z.record(z.string(), z.unknown()),
  memory: z.record(z.string(), z.unknown()),
  alerts: z.object({
    repeatTestWindowDays: z.number().int().positive(),
    drugGroups: z.record(z.string(), z.array(z.string())),
    allergyTemplate: z.string().min(1),
    repeatTestTemplate: z.string().min(1),
    allergyTitle: z.string().min(1),
    repeatTestTitle: z.string().min(1),
    unknownResult: z.string().min(1)
  }),
  features: z.object({
    demoPresets: z.boolean(),
    photoExtraction: z.boolean(),
    voiceDictation: z.boolean(),
    demoAuth: z.boolean()
  })
});

export const demoDataSchema = z.object({
  hospitals: z.array(hospitalSchema).min(1),
  doctors: z.array(doctorSchema),
  patients: z.array(patientSchema),
  consents: z.array(consentSchema),
  visits: z.array(visitSchema),
  medicines: z.array(medicineSchema),
  allergies: z.array(allergySchema),
  tests: z.array(testSchema)
});

/** Backwards-compatible alias for older imports; prefer the split schemas. */
export const configSchema = siteConfigSchema;
