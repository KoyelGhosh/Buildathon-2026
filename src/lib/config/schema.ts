import { z } from "zod";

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
    adminDashboardLabel: z.string().min(1),
    adminDashboardIndex: z.string().min(1),
    manageDoctorsLabel: z.string().min(1),
    manageDoctorsIndex: z.string().min(1),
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
    voiceDictation: z.boolean()
  })
});

/** Backwards-compatible alias for older imports; prefer the split schema. */
export const configSchema = siteConfigSchema;
