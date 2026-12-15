import "server-only";
import { randomUUID } from "node:crypto";
import type { Doctor, DoctorWithHospital, Hospital } from "@/lib/config/types";
import { getSql } from "@/lib/server/db";

type HospitalRow = {
  id: string;
  name: string;
  code: string;
  approved: boolean;
};

export type PendingHospitalRequest = {
  id: string;
  name: string;
  code: string;
  doctorId: string | null;
  doctorName: string | null;
  doctorEmail: string | null;
};

type PendingHospitalRow = {
  id: string;
  name: string;
  code: string;
  doctor_id: string | null;
  doctor_name: string | null;
  doctor_email: string | null;
};

type DoctorRow = {
  id: string;
  name: string;
  email: string;
  hospital_id: string;
  department: string;
  role: string;
};

type DoctorHospitalRow = DoctorRow & {
  hosp_id: string;
  hosp_name: string;
  hosp_code: string;
  hosp_approved: boolean;
};

function toHospital(row: HospitalRow): Hospital {
  return { id: row.id, name: row.name, code: row.code, approved: row.approved };
}

function toDoctor(row: DoctorRow): Doctor {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    hospitalId: row.hospital_id,
    department: row.department,
    role: row.role
  };
}

function toDoctorWithHospital(row: DoctorHospitalRow): DoctorWithHospital {
  return {
    ...toDoctor(row),
    hospital: {
      id: row.hosp_id,
      name: row.hosp_name,
      code: row.hosp_code,
      approved: row.hosp_approved
    }
  };
}

export async function getHospitals(): Promise<Hospital[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, code, approved FROM hospitals ORDER BY id ASC
  `) as HospitalRow[];
  return rows.map(toHospital);
}

export async function getHospitalById(id: string): Promise<Hospital | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, code, approved FROM hospitals WHERE id = ${id}
  `) as HospitalRow[];
  return rows[0] ? toHospital(rows[0]) : null;
}

export async function listPendingHospitals(): Promise<PendingHospitalRequest[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `
      SELECT h.id, h.name, h.code,
             d.id AS doctor_id, d.name AS doctor_name, d.email AS doctor_email
      FROM hospitals h
      LEFT JOIN doctors d ON d.hospital_id = h.id
      WHERE h.approved = FALSE
      ORDER BY h.name ASC, h.id ASC
    `
  )) as PendingHospitalRow[];
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    code: row.code,
    doctorId: row.doctor_id,
    doctorName: row.doctor_name,
    doctorEmail: row.doctor_email
  }));
}

export async function approveHospital(id: string, name: string): Promise<Hospital | null> {
  const sql = getSql();
  const rows = (await sql`
    UPDATE hospitals
    SET name = ${name.trim()}, approved = TRUE
    WHERE id = ${id}
    RETURNING id, name, code, approved
  `) as HospitalRow[];
  return rows[0] ? toHospital(rows[0]) : null;
}

export async function getHospitalByCode(code: string): Promise<Hospital | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, code, approved FROM hospitals WHERE code = ${code}
  `) as HospitalRow[];
  return rows[0] ? toHospital(rows[0]) : null;
}

export async function updateHospital(
  id: string,
  patch: { name?: string; code?: string; approved?: boolean }
): Promise<Hospital | null> {
  const sql = getSql();
  const sets: string[] = [];
  const values: unknown[] = [];
  if (patch.name !== undefined) {
    values.push(patch.name.trim());
    sets.push(`name = $${values.length}`);
  }
  if (patch.code !== undefined) {
    values.push(patch.code.trim());
    sets.push(`code = $${values.length}`);
  }
  if (patch.approved !== undefined) {
    values.push(patch.approved);
    sets.push(`approved = $${values.length}`);
  }
  if (sets.length === 0) return getHospitalById(id);
  values.push(id);
  const rows = (await sql.query(
    `UPDATE hospitals SET ${sets.join(", ")} WHERE id = $${values.length}
     RETURNING id, name, code, approved`,
    values
  )) as HospitalRow[];
  return rows[0] ? toHospital(rows[0]) : null;
}

export type RejectHospitalResult = "rejected" | "not_found" | "not_pending" | "has_visits";

/**
 * Reject a pending hospital application: deletes its doctors and the hospital
 * row (consents cascade). Only pending hospitals can be rejected; an approved
 * hospital must be revoked instead. Blocked when visits reference the hospital.
 */
export async function rejectPendingHospital(id: string): Promise<RejectHospitalResult> {
  const hospital = await getHospitalById(id);
  if (!hospital) return "not_found";
  if (hospital.approved) return "not_pending";

  const sql = getSql();
  const visitRows = (await sql`
    SELECT COUNT(*)::int AS total FROM visits WHERE hospital_id = ${id}
  `) as { total: number }[];
  if (Number(visitRows[0]?.total ?? 0) > 0) return "has_visits";

  await sql.transaction([
    sql`DELETE FROM doctors WHERE hospital_id = ${id}`,
    sql`DELETE FROM hospitals WHERE id = ${id}`
  ]);
  return "rejected";
}

export async function createDoctor(input: {
  name: string;
  email: string;
  hospitalId: string;
  department: string;
  role: string;
}): Promise<Doctor> {
  const sql = getSql();
  const id = `DOC-${randomUUID()}`;
  const rows = (await sql`
    INSERT INTO doctors (id, name, email, hospital_id, department, role)
    VALUES (${id}, ${input.name.trim()}, ${input.email.trim()}, ${input.hospitalId}, ${input.department.trim()}, ${input.role})
    RETURNING id, name, email, hospital_id, department, role
  `) as DoctorRow[];
  return toDoctor(rows[0]);
}

export async function updateDoctor(
  id: string,
  patch: {
    name?: string;
    email?: string;
    hospitalId?: string;
    department?: string;
    role?: string;
  }
): Promise<Doctor | null> {
  const sql = getSql();
  const sets: string[] = [];
  const values: unknown[] = [];
  const fields: [string | undefined, string][] = [
    [patch.name, "name"],
    [patch.email, "email"],
    [patch.hospitalId, "hospital_id"],
    [patch.department, "department"],
    [patch.role, "role"]
  ];
  for (const [value, column] of fields) {
    if (value !== undefined) {
      values.push(column === "email" || column === "name" || column === "department" ? value.trim() : value);
      sets.push(`${column} = $${values.length}`);
    }
  }
  if (sets.length === 0) return getDoctorById(id);
  values.push(id);
  const rows = (await sql.query(
    `UPDATE doctors SET ${sets.join(", ")} WHERE id = $${values.length}
     RETURNING id, name, email, hospital_id, department, role`,
    values
  )) as DoctorRow[];
  return rows[0] ? toDoctor(rows[0]) : null;
}

export async function deleteDoctor(id: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    DELETE FROM doctors WHERE id = ${id} RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}

/**
 * Resolve a Google account to a doctor row. Unknown emails create a pending
 * hospital and doctor so the user is signed in but waits for admin approval.
 */
export async function ensureDoctorForGoogleLogin(input: {
  email: string;
  name?: string | null;
}): Promise<Doctor> {
  const email = input.email.trim();
  const existing = await getDoctorByEmail(email);
  if (existing) return existing;

  const sql = getSql();
  const domain = email.split("@")[1]?.toLowerCase() || "unknown-hospital";
  const hospitalId = `HOSP-${randomUUID()}`;
  const doctorId = `DOC-${randomUUID()}`;
  const doctorName = (input.name?.trim() || email.split("@")[0] || "Hospital doctor").slice(0, 120);

  try {
    await sql`
      INSERT INTO hospitals (id, name, code, approved)
      VALUES (${hospitalId}, ${domain}, ${hospitalId}, FALSE)
    `;
    await sql`
      INSERT INTO doctors (id, name, email, hospital_id, department, role)
      VALUES (${doctorId}, ${doctorName}, ${email}, ${hospitalId}, 'Pending approval', 'doctor')
    `;
  } catch (error) {
    const raced = await getDoctorByEmail(email).catch(() => null);
    if (raced) return raced;
    await sql`
      DELETE FROM hospitals WHERE id = ${hospitalId}
      AND NOT EXISTS (SELECT 1 FROM doctors WHERE hospital_id = ${hospitalId})
    `.catch(() => undefined);
    throw error;
  }

  const created = await getDoctorByEmail(email);
  if (!created) throw new Error("Could not create pending doctor");
  return created;
}

export async function getHospitalName(id: string): Promise<string> {
  const hospital = await getHospitalById(id);
  return hospital?.name ?? id;
}

/** Map of hospital id to name, for callers rendering many records at once. */
export async function getHospitalNames(): Promise<Record<string, string>> {
  const hospitals = await getHospitals();
  return Object.fromEntries(hospitals.map((hospital) => [hospital.id, hospital.name]));
}

export async function getDoctors(): Promise<Doctor[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, email, hospital_id, department, role
    FROM doctors
    ORDER BY id ASC
  `) as DoctorRow[];
  return rows.map(toDoctor);
}

export async function getDoctorsByHospital(hospitalId: string): Promise<Doctor[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, email, hospital_id, department, role
    FROM doctors
    WHERE hospital_id = ${hospitalId}
    ORDER BY name ASC, id ASC
  `) as DoctorRow[];
  return rows.map(toDoctor);
}

export async function getDoctorById(id: string): Promise<Doctor | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, email, hospital_id, department, role
    FROM doctors
    WHERE id = ${id}
  `) as DoctorRow[];
  return rows[0] ? toDoctor(rows[0]) : null;
}

export async function getDoctorByEmail(email: string): Promise<Doctor | null> {
  const sql = getSql();
  const needle = email.trim();
  const rows = (await sql`
    SELECT id, name, email, hospital_id, department, role
    FROM doctors
    WHERE lower(email) = lower(${needle})
  `) as DoctorRow[];
  return rows[0] ? toDoctor(rows[0]) : null;
}

export async function withHospital(doctor: Doctor): Promise<DoctorWithHospital | null> {
  const hospital = await getHospitalById(doctor.hospitalId);
  return hospital ? { ...doctor, hospital } : null;
}

const DOCTOR_WITH_HOSPITAL_COLUMNS = `
  d.id, d.name, d.email, d.hospital_id, d.department, d.role,
  h.id AS hosp_id, h.name AS hosp_name, h.code AS hosp_code,
  h.approved AS hosp_approved
`;

export async function getDoctorWithHospitalByEmail(
  email: string
): Promise<DoctorWithHospital | null> {
  const sql = getSql();
  const needle = email.trim();
  const rows = (await sql.query(
    `
      SELECT ${DOCTOR_WITH_HOSPITAL_COLUMNS}
      FROM doctors d
      JOIN hospitals h ON h.id = d.hospital_id
      WHERE lower(d.email) = lower($1)
    `,
    [needle]
  )) as DoctorHospitalRow[];
  return rows[0] ? toDoctorWithHospital(rows[0]) : null;
}

export async function getDoctorWithHospitalById(
  id: string
): Promise<DoctorWithHospital | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `
      SELECT ${DOCTOR_WITH_HOSPITAL_COLUMNS}
      FROM doctors d
      JOIN hospitals h ON h.id = d.hospital_id
      WHERE d.id = $1
    `,
    [id]
  )) as DoctorHospitalRow[];
  return rows[0] ? toDoctorWithHospital(rows[0]) : null;
}
