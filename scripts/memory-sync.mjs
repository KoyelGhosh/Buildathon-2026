// Backfills every Postgres visit into its patient's Geniffy memory space.
// Usage (with `npm run dev` or another local server already running):
//   npm run memory:sync
// The server route does the work (Postgres + config.json templates + Geniffy SDK)
// and is disabled in production builds.
import { existsSync } from "node:fs";

for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) {
    try {
      process.loadEnvFile(file);
    } catch {
      // Fall through to environment variables already set by the shell.
    }
    break;
  }
}

const base = (
  process.env.MEMORY_SYNC_URL?.trim() ||
  process.env.AUTH_URL?.trim() ||
  "http://localhost:3000"
).replace(/\/+$/, "");

try {
  const response = await fetch(`${base}/api/memory/sync`, { method: "POST" });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const code = body?.error?.code ?? "UNKNOWN";
    console.error(`memory:sync failed (${response.status} ${code}) against ${base}`);
    process.exit(1);
  }
  console.log(
    `memory:sync provider=${body.provider} patients=${body.patients} visits=${body.visits} saved=${body.saved} unavailable=${body.unavailable}`
  );
} catch (error) {
  const message = error instanceof Error ? error.message : "unknown error";
  console.error(
    `memory:sync could not reach ${base} (${message}). Start the app with \`npm run dev\` and run it again.`
  );
  process.exit(1);
}
