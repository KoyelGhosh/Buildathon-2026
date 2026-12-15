import "server-only";
import siteRaw from "@/data/config.json";
import { siteConfigSchema } from "@/lib/config/schema";
import type { AppConfig } from "@/lib/config/types";

let cachedSite: AppConfig | null = null;

/** Static site content/configuration. Clinical data comes from PostgreSQL. */
export function getConfig(): AppConfig {
  if (!cachedSite) {
    siteConfigSchema.parse(siteRaw);
    cachedSite = siteRaw as AppConfig;
  }
  return cachedSite;
}
