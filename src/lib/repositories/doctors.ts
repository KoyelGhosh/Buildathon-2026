import "server-only";
import { randomUUID } from "node:crypto";
import type { Doctor } from "@/lib/config/types";
import { getSql } from "@/lib/server/db";

type DoctorRow = {
  id: string;
  name: string;
  email: string;
  department: string;
  role: string;
  approved: boolean;
};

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

const DOCTOR_COLUMNS = "id, name, email, department, role, approved";

export async function getDoctors(): Promise<Doctor[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${DOCTOR_COLUMNS} FROM doctors ORDER BY name ASC, id ASC`
  )) as DoctorRow[];
  return rows.map(toDoctor);
}

/** Approved doctors only, for patient dropdowns and consent pickers. */
export async function getDoctorsForPicker(): Promise<Doctor[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${DOCTOR_COLUMNS} FROM doctors WHERE approved = TRUE ORDER BY name ASC, id ASC`
  )) as DoctorRow[];
  return rows.map(toDoctor);
}

export async function getDoctorById(id: string): Promise<Doctor | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${DOCTOR_COLUMNS} FROM doctors WHERE id = $1`,
    [id]
  )) as DoctorRow[];
  return rows[0] ? toDoctor(rows[0]) : null;
}

export async function getDoctorByEmail(email: string): Promise<Doctor | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${DOCTOR_COLUMNS} FROM doctors WHERE lower(email) = lower($1)`,
    [email.trim()]
  )) as DoctorRow[];
  return rows[0] ? toDoctor(rows[0]) : null;
}

/**
 * Doctor login lookup: the doctor row plus its scrypt password hash.
 * Resolved fresh on every credential check; the hash never leaves the server.
 */
export async function getDoctorAccountByEmail(
  email: string
): Promise<{ doctor: Doctor; passwordHash: string | null } | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${DOCTOR_COLUMNS}, password_hash FROM doctors WHERE lower(email) = lower($1)`,
    [email.trim()]
  )) as (DoctorRow & { password_hash: string | null })[];
  if (!rows[0]) return null;
  return { doctor: toDoctor(rows[0]), passwordHash: rows[0].password_hash };
}

/** Self-registration: starts unapproved so it lands in the admin queue. */
export async function createDoctorAccount(input: {
  name: string;
  email: string;
  department: string;
  passwordHash: string;
}): Promise<Doctor> {
  const sql = getSql();
  const id = `DOC-${randomUUID()}`;
  const rows = (await sql`
    INSERT INTO doctors (id, name, email, password_hash, department, role, approved)
    VALUES (${id}, ${input.name.trim()}, ${input.email.trim().toLowerCase()}, ${input.passwordHash}, ${input.department.trim()}, 'doctor', FALSE)
    RETURNING ${sql.unsafe(DOCTOR_COLUMNS)}
  `) as DoctorRow[];
  return toDoctor(rows[0]);
}

export async function createDoctor(input: {
  name: string;
  email: string;
  department: string;
  role: string;
  passwordHash: string;
  approved: boolean;
}): Promise<Doctor> {
  const sql = getSql();
  const id = `DOC-${randomUUID()}`;
  const rows = (await sql`
    INSERT INTO doctors (id, name, email, password_hash, department, role, approved)
    VALUES (${id}, ${input.name.trim()}, ${input.email.trim().toLowerCase()}, ${input.passwordHash}, ${input.department.trim()}, ${input.role}, ${input.approved})
    RETURNING ${sql.unsafe(DOCTOR_COLUMNS)}
  `) as DoctorRow[];
  return toDoctor(rows[0]);
}

export async function updateDoctor(
  id: string,
  patch: {
    name?: string;
    email?: string;
    department?: string;
    role?: string;
    passwordHash?: string;
    approved?: boolean;
  }
): Promise<Doctor | null> {
  const sql = getSql();
  const sets: string[] = [];
  const values: unknown[] = [];
  const fields: [unknown, string][] = [
    [patch.name, "name"],
    [patch.email, "email"],
    [patch.department, "department"],
    [patch.role, "role"],
    [patch.passwordHash, "password_hash"],
    [patch.approved, "approved"]
  ];
  for (const [value, column] of fields) {
    if (value !== undefined) {
      values.push(
        typeof value === "string" && column !== "password_hash" && column !== "role"
          ? value.trim()
          : value
      );
      sets.push(`${column} = $${values.length}`);
    }
  }
  if (sets.length === 0) return getDoctorById(id);
  values.push(id);
  const rows = (await sql.query(
    `UPDATE doctors SET ${sets.join(", ")} WHERE id = $${values.length}
     RETURNING ${DOCTOR_COLUMNS}`,
    values
  )) as DoctorRow[];
  return rows[0] ? toDoctor(rows[0]) : null;
}

export async function approveDoctor(id: string): Promise<Doctor | null> {
  const sql = getSql();
  const rows = (await sql`
    UPDATE doctors SET approved = TRUE WHERE id = ${id}
    RETURNING ${sql.unsafe(DOCTOR_COLUMNS)}
  `) as DoctorRow[];
  return rows[0] ? toDoctor(rows[0]) : null;
}

export type RejectDoctorResult = "rejected" | "not_found" | "not_pending" | "has_visits";

/** Reject a pending doctor registration. Blocked when visits reference the doctor. */
export async function rejectPendingDoctor(id: string): Promise<RejectDoctorResult> {
  const doctor = await getDoctorById(id);
  if (!doctor) return "not_found";
  if (doctor.approved) return "not_pending";
  const sql = getSql();
  const visitRows = (await sql`
    SELECT COUNT(*)::int AS total FROM visits WHERE doctor_id = ${id}
  `) as { total: number }[];
  if (Number(visitRows[0]?.total ?? 0) > 0) return "has_visits";
  const rows = (await sql`
    DELETE FROM doctors WHERE id = ${id} RETURNING id
  `) as { id: string }[];
  return rows.length > 0 ? "rejected" : "not_found";
}

export async function countVisitsByDoctor(id: string): Promise<number> {
  const sql = getSql();
  const rows = (await sql`
    SELECT COUNT(*)::int AS total FROM visits WHERE doctor_id = ${id}
  `) as { total: number }[];
  return Number(rows[0]?.total ?? 0);
}

export type DeleteDoctorResult = "deleted" | "not_found" | "has_visits";

export async function deleteDoctor(id: string): Promise<DeleteDoctorResult> {
  const doctor = await getDoctorById(id);
  if (!doctor) return "not_found";
  if ((await countVisitsByDoctor(id)) > 0) return "has_visits";
  const sql = getSql();
  const rows = (await sql`
    DELETE FROM doctors WHERE id = ${id} RETURNING id
  `) as { id: string }[];
  return rows.length > 0 ? "deleted" : "not_found";
}
