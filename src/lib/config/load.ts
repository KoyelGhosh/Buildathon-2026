import "server-only";
import siteRaw from "@/data/config.json";
import demoRaw from "@/data/demo_data_config.json";
import { demoDataSchema, siteConfigSchema } from "@/lib/config/schema";
import type { AppConfig, DemoData } from "@/lib/config/types";

let cachedSite: AppConfig | null = null;
let cachedDemo: DemoData | null = null;

/** Static site content/configuration. */
export function getConfig(): AppConfig {
  if (!cachedSite) {
    siteConfigSchema.parse(siteRaw);
    cachedSite = siteRaw as AppConfig;
  }
  return cachedSite;
}

/** Temporary dynamic demo data until repositories are backed by Neon/Postgres. */
export function getDemoData(): DemoData {
  if (!cachedDemo) {
    demoDataSchema.parse(demoRaw);
    cachedDemo = demoRaw as DemoData;
  }
  return cachedDemo;
}
