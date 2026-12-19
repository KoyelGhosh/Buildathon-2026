import "server-only";

import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let cachedSql: NeonQueryFunction<false, false> | null = null;

/** Neon HTTP client using the pooled connection string. Server-only. */
export function getSql(): NeonQueryFunction<false, false> {
  if (!cachedSql) {
    const url = process.env.NEON_DATABASE_URL?.trim();
    if (!url) {
      throw new Error("NEON_DATABASE_URL is not set. See .env.example.");
    }
    cachedSql = neon(url);
  }
  return cachedSql;
}

/**
 * Format a DATE column as YYYY-MM-DD. The Neon driver returns Date objects
 * for DATE columns, so local date components (not toISOString) are used to
 * avoid a day shift outside UTC.
 */
export function dateString(value: unknown): string {
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  return String(value ?? "");
}

/** Format a TIMESTAMPTZ column as an ISO string. */
export function isoString(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "string") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toISOString();
  }
  return String(value ?? "");
}
