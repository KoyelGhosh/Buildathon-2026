// Runs the Phase 2 SQL files against Neon and prints row counts only.
// Usage:
//   node scripts/db-run.mjs           schema.sql, initial.sql, seed.sql, then counts
//   node scripts/db-run.mjs seed      seed.sql only, then counts
//   node scripts/db-run.mjs reset     DESTRUCTIVE dev reset: reset.sql (drops all
//                                     tables), then schema.sql, initial.sql,
//                                     seed.sql, then counts
//   node scripts/db-run.mjs --verify  counts only
// The connection string comes from NEON_DATABASE_URL_UNPOOLED (direct
// connection for setup) in .env.local and is never printed.
import { existsSync, readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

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

const url =
  process.env.NEON_DATABASE_URL_UNPOOLED?.trim() ||
  process.env.NEON_DATABASE_URL?.trim();
if (!url) {
  console.error("Missing NEON_DATABASE_URL_UNPOOLED / NEON_DATABASE_URL. Set it in .env.local.");
  process.exit(1);
}

const sql = neon(url);
const tables = [
  "hospitals",
  "doctors",
  "patients",
  "consents",
  "visits",
  "medicines",
  "allergies",
  "tests"
];

async function runFile(file) {
  const text = readFileSync(file, "utf8");
  // Files are written one statement per block ending in ";\n" with no
  // semicolons inside string literals, so splitting on that is safe.
  const statements = text
    .split(/;\s*(?:\r?\n|$)/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);
  for (const statement of statements) {
    await sql.query(statement);
  }
  console.log(`ran ${file} (${statements.length} statements)`);
}

async function printCounts() {
  for (const table of tables) {
    const rows = await sql.query(`SELECT count(*)::int AS count FROM ${table}`);
    console.log(`${table}: ${rows[0].count}`);
  }
}

const args = process.argv.slice(2);
try {
  if (args.includes("--verify")) {
    await printCounts();
  } else if (args.includes("reset")) {
    await runFile("db/reset.sql");
    await runFile("db/schema.sql");
    await runFile("db/initial.sql");
    await runFile("db/seed.sql");
    await printCounts();
  } else if (args.includes("seed")) {
    await runFile("db/seed.sql");
    await printCounts();
  } else {
    await runFile("db/schema.sql");
    await runFile("db/initial.sql");
    await runFile("db/seed.sql");
    await printCounts();
  }
} catch (error) {
  console.error(`db-run failed: ${error instanceof Error ? error.message : "unknown error"}`);
  process.exit(1);
}
