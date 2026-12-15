import "server-only";
import { randomUUID } from "node:crypto";
import type {
  ApprovalRequest,
  ApprovalRequestKind,
  ApprovalRequestStatus
} from "@/lib/config/types";
import { isoString, getSql } from "@/lib/server/db";

type ApprovalRequestRow = {
  id: string;
  patient_id: string;
  hospital_id: string;
  doctor_id: string | null;
  kind: ApprovalRequestKind;
  status: ApprovalRequestStatus;
  payload: unknown;
  created_at: unknown;
  decided_at: unknown;
  patient_name?: string;
  hospital_name?: string;
};

function toPayload(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return {};
}

function toRequest(row: ApprovalRequestRow): ApprovalRequest {
  return {
    id: row.id,
    patientId: row.patient_id,
    hospitalId: row.hospital_id,
    doctorId: row.doctor_id ?? null,
    kind: row.kind,
    status: row.status,
    payload: toPayload(row.payload),
    createdAt: isoString(row.created_at),
    decidedAt: row.decided_at ? isoString(row.decided_at) : null,
    ...(row.patient_name !== undefined ? { patientName: row.patient_name } : {}),
    ...(row.hospital_name !== undefined ? { hospitalName: row.hospital_name } : {})
  };
}

/** Raised when a pending request for the same patient + hospital + kind exists. */
export class DuplicateApprovalRequestError extends Error {
  constructor() {
    super("A pending request already exists.");
    this.name = "DuplicateApprovalRequestError";
  }
}

function isUniqueViolation(error: unknown): boolean {
  return Boolean(
    error && typeof error === "object" && "code" in error &&
      String((error as { code?: unknown }).code) === "23505"
  );
}

export async function hasPendingRequest(
  patientId: string,
  hospitalId: string,
  kind: ApprovalRequestKind
): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT id FROM approval_requests
     WHERE patient_id = $1 AND hospital_id = $2 AND kind = $3 AND status = 'pending'
     LIMIT 1`,
    [patientId, hospitalId, kind]
  )) as { id: string }[];
  return rows.length > 0;
}

/**
 * Store a pending approval request. Nothing in the payload is a clinical
 * record until a patient approves it. Duplicate pending requests for the same
 * patient + hospital + kind are rejected (the DB partial unique index also
 * guards the race).
 */
export async function createApprovalRequest(input: {
  patientId: string;
  hospitalId: string;
  doctorId?: string | null;
  kind: ApprovalRequestKind;
  payload?: Record<string, unknown>;
}): Promise<ApprovalRequest> {
  if (await hasPendingRequest(input.patientId, input.hospitalId, input.kind)) {
    throw new DuplicateApprovalRequestError();
  }

  const sql = getSql();
  const id = `REQ-${randomUUID()}`;
  const payload = JSON.stringify(input.payload ?? {});

  try {
    const rows = (await sql.query(
      `INSERT INTO approval_requests (id, patient_id, hospital_id, doctor_id, kind, payload)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       RETURNING id, patient_id, hospital_id, doctor_id, kind, status, payload, created_at, decided_at`,
      [id, input.patientId, input.hospitalId, input.doctorId ?? null, input.kind, payload]
    )) as ApprovalRequestRow[];
    return toRequest(rows[0]);
  } catch (error) {
    if (isUniqueViolation(error)) throw new DuplicateApprovalRequestError();
    throw error;
  }
}

/** Requests the signed-in patient must decide, newest first. */
export async function listPendingRequestsForPatient(
  patientId: string
): Promise<ApprovalRequest[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT r.id, r.patient_id, r.hospital_id, r.doctor_id, r.kind, r.status,
            r.payload, r.created_at, r.decided_at, h.name AS hospital_name
     FROM approval_requests r
     JOIN hospitals h ON h.id = r.hospital_id
     WHERE r.patient_id = $1 AND r.status = 'pending'
     ORDER BY r.created_at DESC, r.id DESC`,
    [patientId]
  )) as ApprovalRequestRow[];
  return rows.map(toRequest);
}

/** Requests sent by one hospital, all statuses, newest first. */
export async function listRequestsForHospital(
  hospitalId: string
): Promise<ApprovalRequest[]> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT r.id, r.patient_id, r.hospital_id, r.doctor_id, r.kind, r.status,
            r.payload, r.created_at, r.decided_at, p.name AS patient_name
     FROM approval_requests r
     JOIN patients p ON p.id = r.patient_id
     WHERE r.hospital_id = $1
     ORDER BY r.created_at DESC, r.id DESC`,
    [hospitalId]
  )) as ApprovalRequestRow[];
  return rows.map(toRequest);
}

export async function getApprovalRequest(id: string): Promise<ApprovalRequest | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `SELECT id, patient_id, hospital_id, doctor_id, kind, status, payload, created_at, decided_at
     FROM approval_requests WHERE id = $1`,
    [id]
  )) as ApprovalRequestRow[];
  return rows[0] ? toRequest(rows[0]) : null;
}

/**
 * Atomically claim a pending request for the signed-in patient. Returns null
 * when the request does not exist, belongs to another patient or was already
 * decided, so a request can never be executed twice.
 */
export async function claimRequest(
  id: string,
  patientId: string
): Promise<ApprovalRequest | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `UPDATE approval_requests
     SET status = 'approved', decided_at = now()
     WHERE id = $1 AND patient_id = $2 AND status = 'pending'
     RETURNING id, patient_id, hospital_id, doctor_id, kind, status, payload, created_at, decided_at`,
    [id, patientId]
  )) as ApprovalRequestRow[];
  return rows[0] ? toRequest(rows[0]) : null;
}

/** Reject a pending request: nothing is inserted or granted. */
export async function rejectRequest(
  id: string,
  patientId: string
): Promise<ApprovalRequest | null> {
  const sql = getSql();
  const rows = (await sql.query(
    `UPDATE approval_requests
     SET status = 'rejected', decided_at = now()
     WHERE id = $1 AND patient_id = $2 AND status = 'pending'
     RETURNING id, patient_id, hospital_id, doctor_id, kind, status, payload, created_at, decided_at`,
    [id, patientId]
  )) as ApprovalRequestRow[];
  return rows[0] ? toRequest(rows[0]) : null;
}

/** Undo a claim when executing an approved record request fails. */
export async function revertClaim(id: string): Promise<void> {
  const sql = getSql();
  await sql.query(
    `UPDATE approval_requests SET status = 'pending', decided_at = NULL
     WHERE id = $1 AND status = 'approved'`,
    [id]
  );
}
