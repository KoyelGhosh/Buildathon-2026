import { NextResponse } from "next/server";
import { apiError, withApi } from "@/lib/api-helpers";
import { syncAllMemory } from "@/lib/memory-sync";

// Development-only Geniffy backfill, called by `npm run memory:sync`.
export const POST = withApi("/api/memory/sync", async () => {
  if (process.env.NODE_ENV === "production") return apiError("FORBIDDEN", 403);
  return NextResponse.json(await syncAllMemory());
});
