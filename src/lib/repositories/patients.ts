import "server-only";
import type { Patient } from "@/lib/config/types";
import { dateString, getSql } from "@/lib/server/db";

export type PatientListItem = Patient & { consent: boolean };

type PatientRow = {
  id: string;
  name: string;
  age: number;
  sex: string;
  summary: string;
  space: string;
  created_at: unknown;
};

type PatientConsentRow = PatientRow & { granted: boolean | null };

function toPatient(row: PatientRow): Patient {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    sex: row.sex,
    summary: row.summary,
    space: row.space,
    createdAt: dateString(row.created_at)
  };
}

export async function getPatients(): Promise<Patient[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, age, sex, summary, space, created_at
    FROM patients
    ORDER BY id ASC
  `) as PatientRow[];
  return rows.map(toPatient);
}

export async function getPatient(id: string): Promise<Patient | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, age, sex, summary, space, created_at
    FROM patients
    WHERE id = ${id}
  `) as PatientRow[];
  return rows[0] ? toPatient(rows[0]) : null;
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

export async function listPatientsForHospital(
  hospitalId: string
): Promise<PatientListItem[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT p.id, p.name, p.age, p.sex, p.summary, p.space, p.created_at,
           c.granted AS granted
    FROM patients p
    LEFT JOIN consents c
      ON c.patient_id = p.id AND c.hospital_id = ${hospitalId}
    ORDER BY p.id ASC
  `) as PatientConsentRow[];
  return rows.map((row) => ({ ...toPatient(row), consent: row.granted ?? false }));
}

export async function listPatientsForHospitalPage(
  hospitalId: string,
  limit: number,
  offset: number
): Promise<{ patients: PatientListItem[]; total: number }> {
  const sql = getSql();
  const [rows, countRows] = (await Promise.all([
    sql.query(
      `SELECT p.id, p.name, p.age, p.sex, p.summary, p.space, p.created_at,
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
