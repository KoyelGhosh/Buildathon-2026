import "server-only";
import type {
  Allergy,
  DiagnosticTest,
  Medicine,
  MedicineStatus,
  PatientRecordSet,
  Visit
} from "@/lib/config/types";
import { dateString, getSql, isoString } from "@/lib/server/db";

export type CreateVisitInput = {
  date: string;
  reason: string;
  diagnosis: string;
  hospitalName: string;
  medicine?: { name: string; dose: string; status: MedicineStatus } | null;
  allergies: string[];
  test?: { name: string; result?: string } | null;
};

type VisitRow = {
  id: string;
  patient_id: string;
  doctor_id: string;
  hospital_name: string;
  date: unknown;
  reason: string;
  diagnosis: string;
  created_at: unknown;
};

type MedicineRow = {
  id: string;
  patient_id: string;
  visit_id: string;
  name: string;
  dose: string;
  status: MedicineStatus;
  prescribed_at: unknown;
};

type AllergyRow = {
  id: string;
  patient_id: string;
  name: string;
  severity: string;
  recorded_at: unknown;
};

type TestRow = {
  id: string;
  patient_id: string;
  visit_id: string;
  name: string;
  date: unknown;
  result: string;
  status: string;
};

const VISIT_COLUMNS = "id, patient_id, doctor_id, hospital_name, date, reason, diagnosis, created_at";
const MEDICINE_COLUMNS = "id, patient_id, visit_id, name, dose, status, prescribed_at";
const ALLERGY_COLUMNS = "id, patient_id, name, severity, recorded_at";
const TEST_COLUMNS = "id, patient_id, visit_id, name, date, result, status";

function toVisit(row: VisitRow): Visit {
  return {
    id: row.id,
    patientId: row.patient_id,
    doctorId: row.doctor_id,
    hospitalName: row.hospital_name ?? "",
    date: dateString(row.date),
    reason: row.reason,
    diagnosis: row.diagnosis,
    createdAt: isoString(row.created_at)
  };
}

function toMedicine(row: MedicineRow): Medicine {
  return {
    id: row.id,
    patientId: row.patient_id,
    visitId: row.visit_id,
    name: row.name,
    dose: row.dose,
    status: row.status,
    prescribedAt: dateString(row.prescribed_at)
  };
}

function toAllergy(row: AllergyRow): Allergy {
  return {
    id: row.id,
    patientId: row.patient_id,
    name: row.name,
    severity: row.severity,
    recordedAt: dateString(row.recorded_at)
  };
}

function toTest(row: TestRow): DiagnosticTest {
  return {
    id: row.id,
    patientId: row.patient_id,
    visitId: row.visit_id,
    name: row.name,
    date: dateString(row.date),
    result: row.result,
    status: row.status
  };
}

export async function getVisits(patientId: string): Promise<Visit[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${VISIT_COLUMNS} FROM visits
     WHERE patient_id = $1
     ORDER BY date DESC, created_at DESC, id DESC`,
    [patientId]
  )) as VisitRow[];
  return rows.map(toVisit);
}

export async function getVisitsPage(
  patientId: string,
  limit: number,
  offset: number
): Promise<{ visits: Visit[]; total: number }> {
  const sql = getSql();
  const [rows, countRows] = (await Promise.all([
    sql.query(
      `SELECT ${VISIT_COLUMNS} FROM visits
       WHERE patient_id = $1
       ORDER BY date DESC, created_at DESC, id DESC
       LIMIT $2 OFFSET $3`,
      [patientId, limit, offset]
    ),
    sql.query(`SELECT COUNT(*)::int AS total FROM visits WHERE patient_id = $1`, [
      patientId
    ])
  ])) as [VisitRow[], { total: number }[]];
  return {
    visits: rows.map(toVisit),
    total: Number(countRows[0]?.total ?? 0)
  };
}

export async function getLatestVisit(patientId: string): Promise<Visit | null> {
  return (await getVisits(patientId))[0] ?? null;
}

export async function getMedicines(patientId: string): Promise<Medicine[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${MEDICINE_COLUMNS} FROM medicines
     WHERE patient_id = $1
     ORDER BY prescribed_at ASC, id ASC`,
    [patientId]
  )) as MedicineRow[];
  return rows.map(toMedicine);
}

export async function getMedicinesForVisit(visitId: string): Promise<Medicine[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${MEDICINE_COLUMNS} FROM medicines
     WHERE visit_id = $1
     ORDER BY id ASC`,
    [visitId]
  )) as MedicineRow[];
  return rows.map(toMedicine);
}

export async function getMedicineById(id: string): Promise<Medicine | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${MEDICINE_COLUMNS} FROM medicines WHERE id = $1`,
    [id]
  )) as MedicineRow[];
  return rows[0] ? toMedicine(rows[0]) : null;
}

export async function getAllergies(patientId: string): Promise<Allergy[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${ALLERGY_COLUMNS} FROM allergies
     WHERE patient_id = $1
     ORDER BY recorded_at ASC, id ASC`,
    [patientId]
  )) as AllergyRow[];
  return rows.map(toAllergy);
}

export async function getTests(patientId: string): Promise<DiagnosticTest[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${TEST_COLUMNS} FROM tests
     WHERE patient_id = $1
     ORDER BY date DESC, id ASC`,
    [patientId]
  )) as TestRow[];
  return rows.map(toTest);
}

export async function getTestsForVisit(visitId: string): Promise<DiagnosticTest[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${TEST_COLUMNS} FROM tests
     WHERE visit_id = $1
     ORDER BY id ASC`,
    [visitId]
  )) as TestRow[];
  return rows.map(toTest);
}

export async function getRecordSet(patientId: string): Promise<PatientRecordSet> {
  const [visits, medicines, allergies, tests] = await Promise.all([
    getVisits(patientId),
    getMedicines(patientId),
    getAllergies(patientId),
    getTests(patientId)
  ]);
  return { visits, medicines, allergies, tests };
}

export async function createVisit(
  input: CreateVisitInput & {
    patientId: string;
    doctorId: string;
  }
): Promise<{ visit: Visit; medicine: Medicine | null; allergies: Allergy[]; test: DiagnosticTest | null }> {
  const sql = getSql();
  const visitId = `VIS-${crypto.randomUUID()}`;
  const allergyNames = input.allergies.map((name) => name.trim()).filter(Boolean);
  const testResult = input.test?.result?.trim() ? input.test.result.trim() : null;

  const queries = [
    sql`
      INSERT INTO visits (id, patient_id, doctor_id, hospital_name, date, reason, diagnosis)
      VALUES (${visitId}, ${input.patientId}, ${input.doctorId}, ${input.hospitalName.trim()}, ${input.date}, ${input.reason}, ${input.diagnosis})
      RETURNING ${sql.unsafe(VISIT_COLUMNS)}
    `
  ];

  const hasMedicine = Boolean(input.medicine?.name);
  if (hasMedicine && input.medicine) {
    queries.push(sql`
      INSERT INTO medicines (id, patient_id, visit_id, name, dose, status, prescribed_at)
      VALUES (${`MED-${crypto.randomUUID()}`}, ${input.patientId}, ${visitId}, ${input.medicine.name}, ${input.medicine.dose}, ${input.medicine.status}, ${input.date})
      RETURNING ${sql.unsafe(MEDICINE_COLUMNS)}
    `);
  }

  for (const name of allergyNames) {
    queries.push(sql`
      INSERT INTO allergies (id, patient_id, name, severity, recorded_at)
      VALUES (${`ALG-${crypto.randomUUID()}`}, ${input.patientId}, ${name}, 'Recorded', ${input.date})
      RETURNING ${sql.unsafe(ALLERGY_COLUMNS)}
    `);
  }

  const hasTest = Boolean(input.test?.name);
  if (hasTest && input.test) {
    queries.push(sql`
      INSERT INTO tests (id, patient_id, visit_id, name, date, result, status)
      VALUES (${`TST-${crypto.randomUUID()}`}, ${input.patientId}, ${visitId}, ${input.test.name}, ${input.date}, ${testResult ?? "ordered"}, ${testResult ? "completed" : "ordered"})
      RETURNING ${sql.unsafe(TEST_COLUMNS)}
    `);
  }

  const results = (await sql.transaction(queries)) as unknown[][];
  let index = 0;
  const visit = toVisit(results[index++][0] as VisitRow);
  const medicine = hasMedicine ? toMedicine(results[index++][0] as MedicineRow) : null;
  const allergies: Allergy[] = [];
  for (let i = 0; i < allergyNames.length; i++) {
    allergies.push(toAllergy(results[index++][0] as AllergyRow));
  }
  const test = hasTest ? toTest(results[index++][0] as TestRow) : null;

  return { visit, medicine, allergies, test };
}

export async function updateMedicine(
  id: string,
  patch: { status?: MedicineStatus; dose?: string }
): Promise<Medicine | null> {
  const sql = getSql();
  const returning = `RETURNING ${MEDICINE_COLUMNS}`;
  let rows: MedicineRow[];
  if (patch.status && patch.dose) {
    rows = (await sql.query(
      `UPDATE medicines SET status = $1, dose = $2 WHERE id = $3 ${returning}`,
      [patch.status, patch.dose, id]
    )) as MedicineRow[];
  } else if (patch.status) {
    rows = (await sql.query(
      `UPDATE medicines SET status = $1 WHERE id = $2 ${returning}`,
      [patch.status, id]
    )) as MedicineRow[];
  } else if (patch.dose) {
    rows = (await sql.query(
      `UPDATE medicines SET dose = $1 WHERE id = $2 ${returning}`,
      [patch.dose, id]
    )) as MedicineRow[];
  } else {
    return getMedicineById(id);
  }
  return rows[0] ? toMedicine(rows[0]) : null;
}

export async function deletePatientHistory(patientId: string): Promise<void> {
  const sql = getSql();
  await sql.transaction([
    sql`DELETE FROM medicines WHERE patient_id = ${patientId}`,
    sql`DELETE FROM tests WHERE patient_id = ${patientId}`,
    sql`DELETE FROM allergies WHERE patient_id = ${patientId}`,
    sql`DELETE FROM visits WHERE patient_id = ${patientId}`
  ]);
}

export async function getVisitById(id: string): Promise<Visit | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${VISIT_COLUMNS} FROM visits WHERE id = $1`,
    [id]
  )) as VisitRow[];
  return rows[0] ? toVisit(rows[0]) : null;
}

export async function getAllergyById(id: string): Promise<Allergy | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${ALLERGY_COLUMNS} FROM allergies WHERE id = $1`,
    [id]
  )) as AllergyRow[];
  return rows[0] ? toAllergy(rows[0]) : null;
}

export async function getTestById(id: string): Promise<DiagnosticTest | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT ${TEST_COLUMNS} FROM tests WHERE id = $1`,
    [id]
  )) as TestRow[];
  return rows[0] ? toTest(rows[0]) : null;
}

export async function countVisitsByDoctor(doctorId: string): Promise<number> {
  const sql = getSql();
  const rows = (await sql`
    SELECT COUNT(*)::int AS total FROM visits WHERE doctor_id = ${doctorId}
  `) as { total: number }[];
  return Number(rows[0]?.total ?? 0);
}

/** Deletes the visit; its medicines and tests cascade away (FK ON DELETE CASCADE). */
export async function deleteVisit(id: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    DELETE FROM visits WHERE id = ${id} RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}

export async function updateVisit(
  id: string,
  patch: {
    date?: string;
    reason?: string;
    diagnosis?: string;
    doctorId?: string;
    hospitalName?: string;
  }
): Promise<Visit | null> {
  const sql = getSql();
  const sets: string[] = [];
  const values: unknown[] = [];
  const fields: [string | undefined, string][] = [
    [patch.date, "date"],
    [patch.reason, "reason"],
    [patch.diagnosis, "diagnosis"],
    [patch.doctorId, "doctor_id"],
    [patch.hospitalName, "hospital_name"]
  ];
  for (const [value, column] of fields) {
    if (value !== undefined) {
      values.push(
        column === "reason" || column === "diagnosis" || column === "hospitalName"
          ? value.trim()
          : value
      );
      sets.push(`${column} = $${values.length}`);
    }
  }
  if (sets.length === 0) return getVisitById(id);
  values.push(id);
  const rows = (await sql.query(
    `UPDATE visits SET ${sets.join(", ")} WHERE id = $${values.length}
     RETURNING ${VISIT_COLUMNS}`,
    values
  )) as VisitRow[];
  return rows[0] ? toVisit(rows[0]) : null;
}

export async function deleteMedicine(id: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    DELETE FROM medicines WHERE id = ${id} RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}

export async function addAllergy(input: {
  patientId: string;
  name: string;
  severity: string;
  recordedAt: string;
}): Promise<Allergy> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO allergies (id, patient_id, name, severity, recorded_at)
    VALUES (${`ALG-${crypto.randomUUID()}`}, ${input.patientId}, ${input.name.trim()}, ${input.severity.trim()}, ${input.recordedAt})
    RETURNING ${sql.unsafe(ALLERGY_COLUMNS)}
  `) as AllergyRow[];
  return toAllergy(rows[0]);
}

export async function deleteAllergy(id: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    DELETE FROM allergies WHERE id = ${id} RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}

export async function addTest(input: {
  patientId: string;
  visitId: string;
  name: string;
  date: string;
  result: string;
  status: string;
}): Promise<DiagnosticTest> {
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO tests (id, patient_id, visit_id, name, date, result, status)
    VALUES (${`TST-${crypto.randomUUID()}`}, ${input.patientId}, ${input.visitId}, ${input.name.trim()}, ${input.date}, ${input.result.trim()}, ${input.status})
    RETURNING ${sql.unsafe(TEST_COLUMNS)}
  `) as TestRow[];
  return toTest(rows[0]);
}

export async function updateTest(
  id: string,
  patch: { name?: string; date?: string; result?: string; status?: string }
): Promise<DiagnosticTest | null> {
  const sql = getSql();
  const sets: string[] = [];
  const values: unknown[] = [];
  const fields: [string | undefined, string][] = [
    [patch.name, "name"],
    [patch.date, "date"],
    [patch.result, "result"],
    [patch.status, "status"]
  ];
  for (const [value, column] of fields) {
    if (value !== undefined) {
      values.push(column === "date" || column === "status" ? value : value.trim());
      sets.push(`${column} = $${values.length}`);
    }
  }
  if (sets.length === 0) return getTestById(id);
  values.push(id);
  const rows = (await sql.query(
    `UPDATE tests SET ${sets.join(", ")} WHERE id = $${values.length}
     RETURNING ${TEST_COLUMNS}`,
    values
  )) as TestRow[];
  return rows[0] ? toTest(rows[0]) : null;
}

export async function deleteTest(id: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`
    DELETE FROM tests WHERE id = ${id} RETURNING id
  `) as { id: string }[];
  return rows.length > 0;
}
