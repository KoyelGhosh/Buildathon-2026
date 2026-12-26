// Runs the Phase 2 SQL files against Neon, loads the CSV seed from
// src/data/seed/ and prints row counts only.
// Usage:
//   node scripts/db-run.mjs           schema.sql, initial.sql, CSV seed, then counts
//   node scripts/db-run.mjs seed      CSV seed only, then counts
//   node scripts/db-run.mjs reset     DESTRUCTIVE dev reset: reset.sql (drops all
//                                     tables), then schema.sql, initial.sql,
//                                     CSV seed, then counts
//   node scripts/db-run.mjs --verify  counts only
// The connection string comes from NEON_DATABASE_URL_UNPOOLED (direct
// connection for setup) in .env.local and is never printed.
import { existsSync, readFileSync } from "node:fs";
import { timingSafeEqual, scryptSync } from "node:crypto";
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
const seedDir = "src/data/seed";
const tables = [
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

function parseCsv(text, file) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  let rowNumber = 1;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      if (field.length > 0) {
        throw new Error(`${file}:${rowNumber}: unexpected quote inside a field`);
      }
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      rows.push({ number: rowNumber, cells: row });
      row = [];
      field = "";
      rowNumber += 1;
    } else {
      field += ch;
    }
  }
  if (inQuotes) throw new Error(`${file}: unclosed quoted field`);
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push({ number: rowNumber, cells: row });
  }
  return rows.filter((entry) => !(entry.cells.length === 1 && entry.cells[0] === ""));
}

function loadCsvTable(name, expectedColumns) {
  const file = `${seedDir}/${name}.csv`;
  const parsed = parseCsv(readFileSync(file, "utf8"), file);
  if (parsed.length === 0) throw new Error(`${file}: missing header row`);
  const header = parsed[0].cells.map((cell) => cell.trim());
  if (header.length !== new Set(header).size) throw new Error(`${file}: duplicate column name`);
  const missing = expectedColumns.filter((column) => !header.includes(column));
  const unexpected = header.filter((column) => !expectedColumns.includes(column));
  if (missing.length || unexpected.length) {
    throw new Error(
      `${file}: columns mismatch (missing: ${missing.join(", ") || "none"}; unexpected: ${unexpected.join(", ") || "none"})`
    );
  }
  return parsed.slice(1).map(({ number, cells }) => {
    if (cells.length !== header.length) {
      throw new Error(`${file}:${number}: expected ${header.length} columns, found ${cells.length}`);
    }
    return { number, row: Object.fromEntries(header.map((column, index) => [column, cells[index]])) };
  });
}

function fail(file, row, message) {
  throw new Error(`${seedDir}/${file}.csv:${row}: ${message}`);
}

function parseBool(file, row, key, value, fallback) {
  if ((value === "" || value === undefined) && fallback !== undefined) return fallback;
  const normalized = String(value ?? "").trim().toLowerCase();
  if (normalized === "true") return true;
  if (normalized === "false") return false;
  fail(file, row, `${key} must be true or false`);
}

function parseDate(file, row, key, value) {
  const text = String(value ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) fail(file, row, `${key} must be YYYY-MM-DD`);
  const date = new Date(`${text}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) {
    fail(file, row, `${key} is not a real calendar date`);
  }
  return text;
}

function parseTimestamp(file, row, key, value) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) fail(file, row, `${key} must be an ISO timestamp`);
  return date.toISOString();
}

function requireText(file, row, key, value) {
  const text = String(value ?? "").trim();
  if (!text) fail(file, row, `${key} is required`);
  return text;
}

function emptyToNull(value) {
  const text = String(value ?? "").trim();
  return text ? text : null;
}

function verifyScrypt(password, stored) {
  const parts = String(stored).split("$");
  if (parts[0] !== "scrypt") return false;
  let N, r, p, saltPart, hashPart;
  if (parts.length === 6) {
    N = Number(parts[1]);
    r = Number(parts[2]);
    p = Number(parts[3]);
    saltPart = parts[4];
    hashPart = parts[5];
  } else if (parts.length === 3) {
    N = 16384;
    r = 8;
    p = 1;
    saltPart = parts[1];
    hashPart = parts[2];
  } else {
    return false;
  }
  if (![N, r, p].every((value) => Number.isInteger(value) && value > 0)) return false;
  try {
    const salt = Buffer.from(saltPart, "base64url");
    const expected = Buffer.from(hashPart, "base64url");
    if (!expected.length) return false;
    const derived = scryptSync(password, salt, expected.length, {
      N,
      r,
      p,
      maxmem: 64 * 1024 * 1024
    });
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

const csvColumns = {
  doctors: ["id", "name", "email", "department", "role", "approved", "password", "password_hash"],
  patients: ["id", "name", "age", "sex", "summary", "email", "password", "password_hash", "created_at"],
  consents: ["patient_id", "doctor_id", "granted"],
  visits: ["id", "patient_id", "doctor_id", "hospital_name", "date", "reason", "diagnosis", "created_at"],
  medicines: ["id", "patient_id", "visit_id", "name", "dose", "status", "prescribed_at"],
  allergies: ["id", "patient_id", "name", "severity", "recorded_at"],
  tests: ["id", "patient_id", "visit_id", "name", "date", "result", "status"]
};

function loadSeedTables() {
  const loaded = {};
  for (const [name, columns] of Object.entries(csvColumns)) {
    loaded[name] = loadCsvTable(name, columns);
  }
  return loaded;
}

function validateSeed(data) {
  const doctorIds = new Set();
  const doctorEmails = new Set();
  for (const { number, row } of data.doctors) {
    const id = requireText("doctors", number, "id", row.id);
    if (!/^DOC-[0-9a-f-]{36}$/.test(id)) fail("doctors", number, "id must look like DOC-<uuid>");
    if (doctorIds.has(id)) fail("doctors", number, `duplicate doctor id ${id}`);
    doctorIds.add(id);
    requireText("doctors", number, "name", row.name);
    const email = requireText("doctors", number, "email", row.email).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("doctors", number, "email is invalid");
    if (doctorEmails.has(email)) fail("doctors", number, `duplicate doctor email ${email}`);
    doctorEmails.add(email);
    const password = requireText("doctors", number, "password", row.password);
    const hash = requireText("doctors", number, "password_hash", row.password_hash);
    if (!hash.startsWith("scrypt$")) fail("doctors", number, "password_hash must be scrypt$...");
    if (!verifyScrypt(password, hash)) {
      fail("doctors", number, "password_hash does not match the raw password");
    }
    requireText("doctors", number, "department", row.department);
    requireText("doctors", number, "role", row.role);
    parseBool("doctors", number, "approved", row.approved);
  }

  const patientIds = new Set();
  const patientSpaces = new Set();
  const patientEmails = new Set();
  for (const { number, row } of data.patients) {
    const id = requireText("patients", number, "id", row.id);
    if (!/^PAT-[0-9A-F]{8}$/.test(id)) fail("patients", number, "id must look like PAT-XXXXXXXX");
    if (patientIds.has(id)) fail("patients", number, `duplicate patient id ${id}`);
    patientIds.add(id);
    const space = `patient_${id.slice(4).toLowerCase()}`;
    if (patientSpaces.has(space)) fail("patients", number, `derived space ${space} collides with another patient`);
    patientSpaces.add(space);
    requireText("patients", number, "name", row.name);
    if (row.age !== "") {
      const age = Number(row.age);
      if (!Number.isInteger(age) || age < 0) fail("patients", number, "age must be a non-negative integer");
    }
    const email = requireText("patients", number, "email", row.email).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("patients", number, "email is invalid");
    if (patientEmails.has(email)) fail("patients", number, `duplicate patient email ${email}`);
    patientEmails.add(email);
    const password = requireText("patients", number, "password", row.password);
    const hash = requireText("patients", number, "password_hash", row.password_hash);
    if (!hash.startsWith("scrypt$")) fail("patients", number, "password_hash must be scrypt$...");
    if (!verifyScrypt(password, hash)) {
      fail("patients", number, "password_hash does not match the raw password");
    }
    parseDate("patients", number, "created_at", row.created_at);
    requireText("patients", number, "summary", row.summary);
  }

  const consentPairs = new Set();
  const consentGranted = new Map();
  for (const { number, row } of data.consents) {
    const patientId = requireText("consents", number, "patient_id", row.patient_id);
    const doctorId = requireText("consents", number, "doctor_id", row.doctor_id);
    if (!patientIds.has(patientId)) fail("consents", number, `unknown patient_id ${patientId}`);
    if (!doctorIds.has(doctorId)) fail("consents", number, `unknown doctor_id ${doctorId}`);
    const pair = `${patientId}|${doctorId}`;
    if (consentPairs.has(pair)) fail("consents", number, `duplicate consent for ${pair}`);
    consentPairs.add(pair);
    const granted = parseBool("consents", number, "granted", row.granted);
    consentGranted.set(pair, granted);
  }

  const visits = new Map();
  for (const { number, row } of data.visits) {
    const id = requireText("visits", number, "id", row.id);
    if (!/^VIS-[0-9a-f-]{36}$/.test(id)) fail("visits", number, "id must look like VIS-<uuid>");
    if (visits.has(id)) fail("visits", number, `duplicate visit id ${id}`);
    const patientId = requireText("visits", number, "patient_id", row.patient_id);
    const doctorId = requireText("visits", number, "doctor_id", row.doctor_id);
    if (!patientIds.has(patientId)) fail("visits", number, `unknown patient_id ${patientId}`);
    if (!doctorIds.has(doctorId)) fail("visits", number, `unknown doctor_id ${doctorId}`);
    if (consentGranted.get(`${patientId}|${doctorId}`) !== true) {
      fail("visits", number, "doctor does not have granted consent for this patient");
    }
    requireText("visits", number, "hospital_name", row.hospital_name);
    parseDate("visits", number, "date", row.date);
    parseTransactionTimestamp("visits", number, "created_at", row.created_at);
    requireText("visits", number, "reason", row.reason);
    requireText("visits", number, "diagnosis", row.diagnosis);
    visits.set(id, { patientId, doctorId });
  }

  const medicineIds = new Set();
  for (const { number, row } of data.medicines) {
    const id = requireText("medicines", number, "id", row.id);
    if (!/^MED-[0-9a-f-]{36}$/.test(id)) fail("medicines", number, "id must look like MED-<uuid>");
    if (medicineIds.has(id)) fail("medicines", number, `duplicate medicine id ${id}`);
    medicineIds.add(id);
    const patientId = requireText("medicines", number, "patient_id", row.patient_id);
    const visitId = requireText("medicines", number, "visit_id", row.visit_id);
    if (!visits.has(visitId)) fail("medicines", number, `unknown visit_id ${visitId}`);
    const visit = visits.get(visitId);
    if (visit.patientId !== patientId) fail("medicines", number, "patient_id does not match the visit");
    const status = requireText("medicines", number, "status", row.status);
    if (!["active", "stopped"].includes(status)) fail("medicines", number, "status must be active or stopped");
    parseDate("medicines", number, "prescribed_at", row.prescribed_at);
    requireText("medicines", number, "name", row.name);
  }

  const allergyIds = new Set();
  for (const { number, row } of data.allergies) {
    const id = requireText("allergies", number, "id", row.id);
    if (!/^ALG-[0-9a-f-]{36}$/.test(id)) fail("allergies", number, "id must look like ALG-<uuid>");
    if (allergyIds.has(id)) fail("allergies", number, `duplicate allergy id ${id}`);
    allergyIds.add(id);
    const patientId = requireText("allergies", number, "patient_id", row.patient_id);
    if (!patientIds.has(patientId)) fail("allergies", number, `unknown patient_id ${patientId}`);
    parseDate("allergies", number, "recorded_at", row.recorded_at);
    requireText("allergies", number, "name", row.name);
  }

  const testIds = new Set();
  for (const { number, row } of data.tests) {
    const id = requireText("tests", number, "id", row.id);
    if (!/^TST-[0-9a-f-]{36}$/.test(id)) fail("tests", number, "id must look like TST-<uuid>");
    if (testIds.has(id)) fail("tests", number, `duplicate test id ${id}`);
    testIds.add(id);
    const patientId = requireText("tests", number, "patient_id", row.patient_id);
    const visitId = requireText("tests", number, "visit_id", row.visit_id);
    if (!visits.has(visitId)) fail("tests", number, `unknown visit_id ${visitId}`);
    const visit = visits.get(visitId);
    if (visit.patientId !== patientId) fail("tests", number, "patient_id does not match the visit");
    parseDate("tests", number, "date", row.date);
    requireText("tests", number, "name", row.name);
    requireText("tests", number, "status", row.status);
  }
}

function parseTransactionTimestamp(file, row, key, value) {
  const text = String(value ?? "").trim();
  if (!text) {
    fail(file, row, `${key} is required`);
  }
  return parseTimestamp(file, row, key, text);
}

const seedSpecs = [
  {
    table: "doctors",
    file: "doctors",
    columns: ["id", "name", "email", "password_hash", "department", "role", "approved"],
    conflict: ["id"],
    transform: ({ row, file, number }) => [
      requireText(file, number, "id", row.id),
      requireText(file, number, "name", row.name),
      requireText(file, number, "email", row.email).toLowerCase(),
      requireText(file, number, "password_hash", row.password_hash),
      requireText(file, number, "department", row.department),
      requireText(file, number, "role", row.role),
      parseBool(file, number, "approved", row.approved)
    ]
  },
  {
    table: "patients",
    file: "patients",
    columns: ["id", "name", "age", "sex", "summary", "space", "email", "password_hash", "created_at"],
    conflict: ["id"],
    transform: ({ row, file, number }) => {
      const id = requireText(file, number, "id", row.id);
      return [
        id,
        requireText(file, number, "name", row.name),
        row.age === "" ? null : Number(row.age),
        emptyToNull(row.sex),
        requireText(file, number, "summary", row.summary),
        `patient_${id.slice(4).toLowerCase()}`,
        emptyToNull(row.email),
        requireText(file, number, "password_hash", row.password_hash),
        parseDate(file, number, "created_at", row.created_at)
      ];
    }
  },
  {
    table: "consents",
    file: "consents",
    columns: ["patient_id", "doctor_id", "granted"],
    conflict: ["patient_id", "doctor_id"],
    transform: ({ row, file, number }) => [
      requireText(file, number, "patient_id", row.patient_id),
      requireText(file, number, "doctor_id", row.doctor_id),
      parseBool(file, number, "granted", row.granted)
    ]
  },
  {
    table: "visits",
    file: "visits",
    columns: ["id", "patient_id", "doctor_id", "hospital_name", "date", "reason", "diagnosis", "created_at"],
    conflict: ["id"],
    transform: ({ row, file, number }) => [
      requireText(file, number, "id", row.id),
      requireText(file, number, "patient_id", row.patient_id),
      requireText(file, number, "doctor_id", row.doctor_id),
      requireText(file, number, "hospital_name", row.hospital_name),
      parseDate(file, number, "date", row.date),
      requireText(file, number, "reason", row.reason),
      requireText(file, number, "diagnosis", row.diagnosis),
      parseTransactionTimestamp(file, number, "created_at", row.created_at)
    ]
  },
  {
    table: "medicines",
    file: "medicines",
    columns: ["id", "patient_id", "visit_id", "name", "dose", "status", "prescribed_at"],
    conflict: ["id"],
    transform: ({ row, file, number }) => [
      requireText(file, number, "id", row.id),
      requireText(file, number, "patient_id", row.patient_id),
      requireText(file, number, "visit_id", row.visit_id),
      requireText(file, number, "name", row.name),
      String(row.dose ?? "").trim(),
      requireText(file, number, "status", row.status),
      parseDate(file, number, "prescribed_at", row.prescribed_at)
    ]
  },
  {
    table: "allergies",
    file: "allergies",
    columns: ["id", "patient_id", "name", "severity", "recorded_at"],
    conflict: ["id"],
    transform: ({ row, file, number }) => [
      requireText(file, number, "id", row.id),
      requireText(file, number, "patient_id", row.patient_id),
      requireText(file, number, "name", row.name),
      String(row.severity ?? "").trim(),
      parseDate(file, number, "recorded_at", row.recorded_at)
    ]
  },
  {
    table: "tests",
    file: "tests",
    columns: ["id", "patient_id", "visit_id", "name", "date", "result", "status"],
    conflict: ["id"],
    transform: ({ row, file, number }) => [
      requireText(file, number, "id", row.id),
      requireText(file, number, "patient_id", row.patient_id),
      requireText(file, number, "visit_id", row.visit_id),
      requireText(file, number, "name", row.name),
      parseDate(file, number, "date", row.date),
      String(row.result ?? "").trim(),
      requireText(file, number, "status", row.status)
    ]
  }
];

async function upsertSeedTable(spec, rows) {
  if (rows.length === 0) return 0;
  const params = [];
  const tuples = rows.map(({ number, row }) => {
    const values = spec.transform({ row, file: spec.file, number });
    if (values.length !== spec.columns.length) {
      throw new Error(`${spec.file}: transform returned wrong value count`);
    }
    const placeholders = values.map((value, index) => {
      params.push(value);
      const column = spec.columns[index];
      return spec.jsonColumns?.includes(column) ? `$${params.length}::jsonb` : `$${params.length}`;
    });
    return `(${placeholders.join(", ")})`;
  });
  const conflictColumns = spec.conflict.join(", ");
  const updateColumns = spec.columns.filter((column) => !spec.conflict.includes(column));
  const conflictAction = updateColumns.length
    ? `DO UPDATE SET ${updateColumns.map((column) => `${column} = EXCLUDED.${column}`).join(", ")}`
    : "DO NOTHING";
  const statement = `INSERT INTO ${spec.table} (${spec.columns.join(", ")}) VALUES ${tuples.join(", ")}
ON CONFLICT (${conflictColumns}) ${conflictAction}`;
  await sql.query(statement, params);
  return rows.length;
}

async function seedFromCsv() {
  const data = loadSeedTables();
  validateSeed(data);
  for (const spec of seedSpecs) {
    const count = await upsertSeedTable(spec, data[spec.file]);
    console.log(`seeded ${seedDir}/${spec.file}.csv (${count} rows)`);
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
    await seedFromCsv();
    await printCounts();
  } else if (args.includes("seed")) {
    await seedFromCsv();
    await printCounts();
  } else {
    await runFile("db/schema.sql");
    await runFile("db/initial.sql");
    await seedFromCsv();
    await printCounts();
  }
} catch (error) {
  console.error(`db-run failed: ${error instanceof Error ? error.message : "unknown error"}`);
  process.exit(1);
}
