import "server-only";
import { randomUUID } from "node:crypto";
import type { Doctor, Patient } from "@/lib/config/types";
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

type DoctorRow = {
  id: string;
  name: string;
  email: string;
  department: string;
  role: string;
  approved: boolean;
};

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

function toDoctor(row: DoctorRow): Doctor {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    department: row.department,
    role: row.role,
    approved: row.approved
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
 * Patient login lookup: the patient row plus its scrypt password hash.
 * Resolved fresh on every credential check; the hash never leaves the server.
 */
export async function getPatientAccountByEmail(
  email: string
): Promise<{ patient: Patient; passwordHash: string | null } | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${PATIENT_COLUMNS}, password_hash FROM patients WHERE lower(email) = lower($1)`,
    [email.trim()]
  )) as (PatientRow & { password_hash: string | null })[];
  if (!rows[0]) return null;
  return { patient: toPatient(rows[0]), passwordHash: rows[0].password_hash };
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

/**
 * Patient self-registration: creates the patient row with a password hash and
 * its own memory space. Age/sex stay null until the patient fills them in.
 */
export async function createPatientAccount(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<Patient> {
  const sql = getSql();
  const id = `PAT-${randomUUID().slice(0, 8).toUpperCase()}`;
  const space = `patient_${randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString().slice(0, 10);
  const rows = (await sql`
    INSERT INTO patients (id, name, age, sex, summary, space, email, password_hash, created_at)
    VALUES (${id}, ${input.name.trim()}, NULL, NULL, '', ${space}, ${input.email.trim().toLowerCase()}, ${input.passwordHash}, ${createdAt})
    RETURNING id, name, age, sex, summary, space, email, created_at
  `) as PatientRow[];
  return toPatient(rows[0]);
}

export async function getConsent(patientId: string, doctorId: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    SELECT granted FROM consents
    WHERE patient_id = ${patientId} AND doctor_id = ${doctorId}
  `) as { granted: boolean }[];
  return rows[0]?.granted ?? false;
}

export async function setConsent(
  patientId: string,
  doctorId: string,
  granted: boolean
): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO consents (patient_id, doctor_id, granted)
    VALUES (${patientId}, ${doctorId}, ${granted})
    ON CONFLICT (patient_id, doctor_id) DO UPDATE SET granted = EXCLUDED.granted
    RETURNING granted
  `) as { granted: boolean }[];
  return rows[0]?.granted ?? granted;
}

export type ConsentRow = {
  patientId: string;
  doctorId: string;
  granted: boolean;
};

export async function getConsentsForPatient(patientId: string): Promise<ConsentRow[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT patient_id, doctor_id, granted FROM consents
    WHERE patient_id = ${patientId}
    ORDER BY doctor_id ASC
  `) as { patient_id: string; doctor_id: string; granted: boolean }[];
  return rows.map((row) => ({
    patientId: row.patient_id,
    doctorId: row.doctor_id,
    granted: row.granted
  }));
}

export async function getAllConsents(): Promise<ConsentRow[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT patient_id, doctor_id, granted FROM consents
    ORDER BY patient_id ASC, doctor_id ASC
  `) as { patient_id: string; doctor_id: string; granted: boolean }[];
  return rows.map((row) => ({
    patientId: row.patient_id,
    doctorId: row.doctor_id,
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
  const id = `PAT-${randomUUID().slice(0, 8).toUpperCase()}`;
  const space = `patient_${randomUUID().slice(0, 8)}`;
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

/** Patients who currently hold granted consent for this doctor (only these are visible). */
export async function listPatientsForDoctor(doctorId: string): Promise<Patient[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT p.id, p.name, p.age, p.sex, p.summary, p.space, p.email, p.created_at
     FROM patients p
     JOIN consents c ON c.patient_id = p.id
     WHERE c.doctor_id = $1 AND c.granted = TRUE
     ORDER BY p.name ASC, p.id ASC`,
    [doctorId]
  )) as PatientRow[];
  return rows.map(toPatient);
}

export async function listPatientsForDoctorPage(
  doctorId: string,
  limit: number,
  offset: number
): Promise<{ patients: PatientListItem[]; total: number }> {
  const sql = getSql();
  const [rows, countRows] = (await Promise.all([
    sql.query(
      `SELECT p.id, p.name, p.age, p.sex, p.summary, p.space, p.email, p.created_at
       FROM patients p
       JOIN consents c ON c.patient_id = p.id
       WHERE c.doctor_id = $1 AND c.granted = TRUE
       ORDER BY p.name ASC, p.id ASC
       LIMIT $2 OFFSET $3`,
      [doctorId, limit, offset]
    ),
    sql.query(
      `SELECT COUNT(*)::int AS total FROM consents WHERE doctor_id = $1 AND granted = TRUE`,
      [doctorId]
    )
  ])) as [PatientRow[], { total: number }[]];
  return {
    patients: rows.map((row) => ({ ...toPatient(row), consent: true })),
    total: Number(countRows[0]?.total ?? 0)
  };
}

/** Approved doctors who currently hold this patient's granted consent. */
export async function listGrantedDoctors(patientId: string): Promise<Doctor[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT d.id, d.name, d.email, d.department, d.role, d.approved
     FROM consents c
     JOIN doctors d ON d.id = c.doctor_id
     WHERE c.patient_id = $1 AND c.granted = TRUE AND d.approved = TRUE
     ORDER BY d.name ASC, d.id ASC`,
    [patientId]
  )) as DoctorRow[];
  return rows.map(toDoctor);
}
