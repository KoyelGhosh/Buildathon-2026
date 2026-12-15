import "server-only";
import raw from "@/data/demo_data_config.json";
import { configSchema } from "@/lib/config/schema";
import type { AppConfig } from "@/lib/config/types";

let cached: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (!cached) {
    configSchema.parse(raw);
    cached = raw as AppConfig;
  }
  return cached;
}
