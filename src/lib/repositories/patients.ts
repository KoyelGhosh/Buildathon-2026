import "server-only";
import { randomUUID } from "node:crypto";
import type { Hospital, Patient } from "@/lib/config/types";
import { dateString, getSql } from "@/lib/server/db";

export type PatientListItem = Patient & { consent: boolean };

type PatientRow = {
  id: string;
  name: string;
  age: number | null;
  sex: string | null;
  summary: string;
  space: string;
  email: string | null;
  created_at: unknown;
};

type PatientConsentRow = PatientRow & { granted: boolean | null };

const PATIENT_COLUMNS = "id, name, age, sex, summary, space, email, created_at";

function toPatient(row: PatientRow): Patient {
  return {
    id: row.id,
    name: row.name,
    age: row.age ?? null,
    sex: row.sex ?? null,
    summary: row.summary,
    space: row.space,
    email: row.email ?? null,
    createdAt: dateString(row.created_at)
  };
}

export async function getPatients(): Promise<Patient[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${PATIENT_COLUMNS} FROM patients ORDER BY id ASC`
  )) as PatientRow[];
  return rows.map(toPatient);
}

export async function getPatient(id: string): Promise<Patient | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${PATIENT_COLUMNS} FROM patients WHERE id = $1`,
    [id]
  )) as PatientRow[];
  return rows[0] ? toPatient(rows[0]) : null;
}

export async function getPatientByEmail(email: string): Promise<Patient | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${PATIENT_COLUMNS} FROM patients WHERE lower(email) = lower($1)`,
    [email.trim()]
  )) as PatientRow[];
  return rows[0] ? toPatient(rows[0]) : null;
}

/**
 * Resolve a Google account to a patient row. Unknown emails create a patient
 * with only name + email; age/sex stay null until the patient fills them in on
 * their own profile page (Phase 4).
 */
export async function ensurePatientForGoogleLogin(input: {
  email: string;
  name?: string | null;
}): Promise<Patient> {
  const email = input.email.trim();
  const existing = await getPatientByEmail(email);
  if (existing) return existing;

  const sql = getSql();
  const id = `PAT-${randomUUID().slice(0, 8).toUpperCase()}`;
  const space = `patient_${randomUUID().slice(0, 8)}`;
  const name = (input.name?.trim() || email.split("@")[0] || "Patient").slice(0, 120);
  const createdAt = new Date().toISOString().slice(0, 10);

  try {
    await sql`
      INSERT INTO patients (id, name, age, sex, summary, space, email, created_at)
      VALUES (${id}, ${name}, NULL, NULL, '', ${space}, ${email}, ${createdAt})
    `;
  } catch (error) {
    const raced = await getPatientByEmail(email).catch(() => null);
    if (raced) return raced;
    throw error;
  }

  const created = await getPatientByEmail(email);
  if (!created) throw new Error("Could not create patient account");
  return created;
}

export async function getConsent(patientId: string, hospitalId: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    SELECT granted FROM consents
    WHERE patient_id = ${patientId} AND hospital_id = ${hospitalId}
  `) as { granted: boolean }[];
  return rows[0]?.granted ?? false;
}

export async function setConsent(
  patientId: string,
  hospitalId: string,
  granted: boolean
): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO consents (patient_id, hospital_id, granted)
    VALUES (${patientId}, ${hospitalId}, ${granted})
    ON CONFLICT (patient_id, hospital_id) DO UPDATE SET granted = EXCLUDED.granted
    RETURNING granted
  `) as { granted: boolean }[];
  return rows[0]?.granted ?? granted;
}

export type ConsentRow = {
  patientId: string;
  hospitalId: string;
  granted: boolean;
};

export async function getConsentsForPatient(patientId: string): Promise<ConsentRow[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT patient_id, hospital_id, granted FROM consents
    WHERE patient_id = ${patientId}
    ORDER BY hospital_id ASC
  `) as { patient_id: string; hospital_id: string; granted: boolean }[];
  return rows.map((row) => ({
    patientId: row.patient_id,
    hospitalId: row.hospital_id,
    granted: row.granted
  }));
}

export async function getAllConsents(): Promise<ConsentRow[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT patient_id, hospital_id, granted FROM consents
    ORDER BY patient_id ASC, hospital_id ASC
  `) as { patient_id: string; hospital_id: string; granted: boolean }[];
  return rows.map((row) => ({
    patientId: row.patient_id,
    hospitalId: row.hospital_id,
    granted: row.granted
  }));
}

export async function createPatient(input: {
  name: string;
  age: number;
  sex: string;
  summary: string;
  createdAt: string;
}): Promise<Patient> {
  const sql = getSql();
  const id = `PAT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const space = `patient_${crypto.randomUUID().slice(0, 8)}`;
  const rows = (await sql`
    INSERT INTO patients (id, name, age, sex, summary, space, created_at)
    VALUES (${id}, ${input.name.trim()}, ${input.age}, ${input.sex.trim()}, ${input.summary.trim()}, ${space}, ${input.createdAt})
    RETURNING id, name, age, sex, summary, space, email, created_at
  `) as PatientRow[];
  return toPatient(rows[0]);
}

export async function updatePatient(
  id: string,
  patch: { name?: string; age?: number; sex?: string; summary?: string }
): Promise<Patient | null> {
  const sql = getSql();
  const sets: string[] = [];
  const values: unknown[] = [];
  const fields: [string | number | undefined, string][] = [
    [patch.name, "name"],
    [patch.age, "age"],
    [patch.sex, "sex"],
    [patch.summary, "summary"]
  ];
  for (const [value, column] of fields) {
    if (value !== undefined) {
      values.push(typeof value === "string" ? value.trim() : value);
      sets.push(`${column} = $${values.length}`);
    }
  }
  if (sets.length === 0) return getPatient(id);
  values.push(id);
  const rows = (await sql.query(
    `UPDATE patients SET ${sets.join(", ")} WHERE id = $${values.length}
     RETURNING id, name, age, sex, summary, space, email, created_at`,
    values
  )) as PatientRow[];
  return rows[0] ? toPatient(rows[0]) : null;
}

/** Deletes the patient and (via FK cascade) all of their clinical history. */
export async function deletePatient(id: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    DELETE FROM patients WHERE id = ${id} RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}

export async function listPatientsForHospital(
  hospitalId: string
): Promise<PatientListItem[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT p.id, p.name, p.age, p.sex, p.summary, p.space, p.email, p.created_at,
            c.granted AS granted
     FROM patients p
     LEFT JOIN consents c
       ON c.patient_id = p.id AND c.hospital_id = $1
     ORDER BY p.id ASC`,
    [hospitalId]
  )) as PatientConsentRow[];
  return rows.map((row) => ({ ...toPatient(row), consent: row.granted ?? false }));
}

/** Hospitals that currently hold granted consent for one patient. */
export async function listGrantedHospitals(patientId: string): Promise<Hospital[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT h.id, h.name, h.code, h.approved
     FROM consents c
     JOIN hospitals h ON h.id = c.hospital_id
     WHERE c.patient_id = $1 AND c.granted = TRUE
     ORDER BY h.name ASC, h.id ASC`,
    [patientId]
  )) as { id: string; name: string; code: string; approved: boolean }[];
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    code: row.code,
    approved: row.approved
  }));
}

export async function listPatientsForHospitalPage(
  hospitalId: string,
  limit: number,
  offset: number
): Promise<{ patients: PatientListItem[]; total: number }> {
  const sql = getSql();
  const [rows, countRows] = (await Promise.all([
    sql.query(
      `SELECT p.id, p.name, p.age, p.sex, p.summary, p.space, p.email, p.created_at,
              c.granted AS granted
       FROM patients p
       LEFT JOIN consents c
         ON c.patient_id = p.id AND c.hospital_id = $1
       ORDER BY p.id ASC
       LIMIT $2 OFFSET $3`,
      [hospitalId, limit, offset]
    ),
    sql`SELECT COUNT(*)::int AS total FROM patients`
  ])) as [PatientConsentRow[], { total: number }[]];
  return {
    patients: rows.map((row) => ({ ...toPatient(row), consent: row.granted ?? false })),
    total: Number(countRows[0]?.total ?? 0)
  };
}
