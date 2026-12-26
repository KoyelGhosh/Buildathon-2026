import { NextResponse } from "next/server";
import { auth } from "@/auth";
import type { DoctorWithHospital, Patient } from "@/lib/config/types";
import { getSessionDoctor, getSessionHospital, getSessionPatient, getSessionRole, type HospitalSession } from "@/lib/session";
import { getConsent } from "@/lib/repositories/patients";
import { idSchema } from "@/lib/validation";

const MAX_BODY_BYTES = 32 * 1024;

const memoryRateHits = new Map<string, number[]>();
const MEMORY_RATE_LIMIT = 15;
const MEMORY_RATE_WINDOW_MS = 60_000;

/** Simple per-key in-process throttle for paid memory questions. */
export function enforceMemoryRateLimit(key: string): NextResponse | null {
  const now = Date.now();
  const hits = (memoryRateHits.get(key) ?? []).filter(
    (time) => now - time < MEMORY_RATE_WINDOW_MS
  );
  if (hits.length >= MEMORY_RATE_LIMIT) return apiError("RATE_LIMITED", 429);
  hits.push(now);
  memoryRateHits.set(key, hits);
  if (memoryRateHits.size > 1000) {
    for (const [entryKey, times] of memoryRateHits) {
      if (!times.length || now - times[times.length - 1] >= MEMORY_RATE_WINDOW_MS) {
        memoryRateHits.delete(entryKey);
      }
    }
  }
  return null;
}

export type ApiLogContext = {
  requestId: string;
  doctorId?: string;
  patientId?: string;
  hospitalId?: string;
};

export function apiError(
  code: string,
  status: number,
  fields?: Record<string, string>
): NextResponse {
  return NextResponse.json({ error: { code, ...(fields ? { fields } : {}) } }, { status });
}

/**
 * Hospital principal for every clinical endpoint. Patient sessions fail
 * closed here (403), so no doctor API can ever serve another patient's data.
 * Admin sessions keep acting through the impersonated doctor's hospital.
 */
export async function requireApiHospital(
  log?: ApiLogContext
): Promise<{ hospital: HospitalSession; error?: never } | { hospital?: never; error: NextResponse }> {
  const role = await getSessionRole();
  if (!role) return { error: apiError("UNAUTHORIZED", 401) };
  if (role === "patient") return { error: apiError("FORBIDDEN", 403) };

  if (role === "admin") {
    const doctor = await getSessionDoctor();
    if (!doctor) return { error: apiError("FORBIDDEN", 403) };
    if (log) {
      log.doctorId = doctor.id;
      log.hospitalId = doctor.hospitalId;
    }
    return {
      hospital: {
        hospitalId: doctor.hospitalId,
        hospital: doctor.hospital,
        hospitalEmail: doctor.email,
        isAdmin: true,
        doctorId: doctor.id
      }
    };
  }

  const hospitalSession = await getSessionHospital();
  if (!hospitalSession) return { error: apiError("UNAUTHORIZED", 401) };
  if (log) log.hospitalId = hospitalSession.hospitalId;
  if (!hospitalSession.hospital.approved) {
    return { error: apiError("PENDING_APPROVAL", 403) };
  }
  return { hospital: hospitalSession };
}

/** Patient principal; every other role is refused (own row only). */
export async function requireApiPatient(
  log?: ApiLogContext
): Promise<{ patient: Patient; error?: never } | { patient?: never; error: NextResponse }> {
  const role = await getSessionRole();
  if (!role) return { error: apiError("UNAUTHORIZED", 401) };
  if (role !== "patient") return { error: apiError("FORBIDDEN", 403) };

  const patient = await getSessionPatient();
  if (!patient) return { error: apiError("UNAUTHORIZED", 401) };
  if (log) log.patientId = patient.id;
  return { patient };
}

export async function requireApiAdmin(): Promise<
  { admin: { email: string }; error?: never } | { admin?: never; error: NextResponse }
> {
  const session = await auth();
  if (!session?.user?.email) return { error: apiError("UNAUTHORIZED", 401) };
  if (session.user.role !== "admin") return { error: apiError("FORBIDDEN", 403) };
  return { admin: { email: session.user.email } };
}

/**
 * Admin session plus the doctor row it resolves to (the impersonated doctor).
 * Clinical admin operations use that doctor's hospital for consent checks, so
 * admin sign-in never bypasses patient consent.
 */
export async function requireApiAdminDoctor(
  log?: ApiLogContext
): Promise<
  | { admin: { email: string }; doctor: DoctorWithHospital; error?: never }
  | { admin?: never; doctor?: never; error: NextResponse }
> {
  const adminResult = await requireApiAdmin();
  if (adminResult.error) return adminResult;
  const doctor = await getSessionDoctor();
  if (!doctor) return { error: apiError("UNAUTHORIZED", 401) };
  if (log) {
    log.doctorId = doctor.id;
    log.hospitalId = doctor.hospitalId;
  }
  return { admin: adminResult.admin, doctor };
}

export async function requireApiConsent(
  hospitalId: string,
  patientId: string
): Promise<NextResponse | null> {
  if (!(await getConsent(patientId, hospitalId))) {
    return apiError("FORBIDDEN_CONSENT", 403);
  }
  return null;
}

export function zodFields(error: { issues: { path: PropertyKey[]; message: string }[] }): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "form";
    fields[key] = issue.message;
  }
  return fields;
}

/** Validate a path id with the shared id schema. */
export function parseIdParam(
  value: string
): { id: string; error?: never } | { id?: never; error: NextResponse } {
  const parsed = idSchema.safeParse(value);
  if (!parsed.success) {
    return { error: apiError("VALIDATION_FAILED", 400, zodFields(parsed.error)) };
  }
  return { id: parsed.data };
}

/**
 * Read and parse a JSON request body with a byte-size limit applied before
 * JSON.parse. Invalid JSON, empty bodies and oversized bodies all become
 * 400 VALIDATION_FAILED with a field message.
 */
export async function readJsonBody(
  request: Request
): Promise<{ data: unknown; error?: never } | { data?: never; error: NextResponse }> {
  const tooLarge = () =>
    apiError("VALIDATION_FAILED", 400, { body: "Request body is too large." });

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const length = Number(contentLength);
    if (Number.isFinite(length) && length > MAX_BODY_BYTES) return { error: tooLarge() };
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return { error: apiError("VALIDATION_FAILED", 400, { body: "Could not read request body." }) };
  }
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
    return { error: tooLarge() };
  }
  if (!text.trim()) {
    return { error: apiError("VALIDATION_FAILED", 400, { body: "Body must be JSON." }) };
  }
  try {
    return { data: JSON.parse(text) as unknown };
  } catch {
    return { error: apiError("VALIDATION_FAILED", 400, { body: "Invalid JSON." }) };
  }
}

/** Map thrown errors to generic server errors without leaking details. */
function mapServerError(error: unknown): NextResponse {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code ?? "")
      : "";
  const isDatabaseIssue =
    message.includes("neon_database_url") ||
    message.includes("fetch failed") ||
    message.includes("econnrefused") ||
    message.includes("enotfound") ||
    message.includes("etimedout") ||
    message.includes("connection") ||
    message.includes("timeout") ||
    message.includes("database") ||
    code.startsWith("08") ||
    code === "57P01" ||
    code === "57P03";

  if (isDatabaseIssue) return apiError("DB_UNAVAILABLE", 503);
  return apiError("INTERNAL_ERROR", 500);
}

type ApiHandler<P> = (
  request: Request,
  context: { params: Promise<P> },
  log: ApiLogContext
) => Promise<NextResponse>;

/**
 * Wrap a route handler with request logging and generic error mapping.
 * Logs method, route pattern, status, duration, request id, doctor/hospital id
 * and error code only. Never logs request or response bodies.
 */
export function withApi<P extends Record<string, string>>(route: string, handler: ApiHandler<P>) {
  return async (request: Request, context: { params: Promise<P> }): Promise<NextResponse> => {
    const startedAt = Date.now();
    const requestId = crypto.randomUUID();
    const log: ApiLogContext = { requestId };
    let response: NextResponse;

    try {
      response = await handler(request, context, log);
    } catch (error) {
      response = mapServerError(error);
    }

    let errorCode: string | null = null;
    if (!response.ok) {
      try {
        const body = (await response.clone().json()) as { error?: { code?: string } };
        errorCode = body?.error?.code ?? null;
      } catch {
        errorCode = null;
      }
    }

    response.headers.set("x-request-id", requestId);
    console.info(
      JSON.stringify({
        type: "api_request",
        requestId,
        method: request.method,
        route,
        status: response.status,
        durationMs: Date.now() - startedAt,
        doctorId: log.doctorId ?? null,
        hospitalId: log.hospitalId ?? null,
        patientId: log.patientId ?? null,
        errorCode
      })
    );
    return response;
  };
}

/** Audit-style log for consent changes, history deletion and approval decisions. */
export function auditLog(
  event: "consent_update" | "patient_history_delete" | "approval_decision",
  fields: {
    requestId?: string;
    doctorId?: string | null;
    hospitalId: string;
    patientId: string;
    granted?: boolean;
    requestKind?: string;
    decision?: "approve" | "reject";
  }
): void {
  console.info(
    JSON.stringify({
      type: "audit",
      event,
      ...fields
    })
  );
}
