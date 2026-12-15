import "server-only";
import type { Doctor, DoctorWithHospital, Hospital } from "@/lib/config/types";
import { getSql } from "@/lib/server/db";

type HospitalRow = {
  id: string;
  name: string;
  code: string;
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
};

function toHospital(row: HospitalRow): Hospital {
  return { id: row.id, name: row.name, code: row.code };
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
    hospital: { id: row.hosp_id, name: row.hosp_name, code: row.hosp_code }
  };
}

export async function getHospitals(): Promise<Hospital[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, code FROM hospitals ORDER BY id ASC
  `) as HospitalRow[];
  return rows.map(toHospital);
}

export async function getHospitalById(id: string): Promise<Hospital | null> {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, code FROM hospitals WHERE id = ${id}
  `) as HospitalRow[];
  return rows[0] ? toHospital(rows[0]) : null;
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
  h.id AS hosp_id, h.name AS hosp_name, h.code AS hosp_code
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
