import type {
  Alert,
  MedicineStatus,
  SummaryResult
} from "@/lib/config/types";

export class ApiError extends Error {
  code: string;
  status: number;
  fields?: Record<string, string>;

  constructor(code: string, status: number, fields?: Record<string, string>) {
    super(code);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

type ErrorResponse = {
  error?: { code?: string; fields?: Record<string, string> };
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {})
    }
  });
  const body = (await response.json().catch(() => null)) as (T & ErrorResponse) | null;
  if (!response.ok) {
    throw new ApiError(
      body?.error?.code ?? "UNKNOWN",
      response.status,
      body?.error?.fields
    );
  }
  return body as T;
}

export type CheckPayload = {
  date: string;
  medicine: { name: string; dose: string; status: MedicineStatus } | null;
  allergy: string;
  test: string;
};

export type CheckResponse = {
  alerts: Alert[];
  factPreview: string[];
};

export type CreateVisitPayload = {
  date: string;
  reason: string;
  diagnosis: string;
  medicine: { name: string; dose: string; status: MedicineStatus } | null;
  allergies: string[];
  test: { name: string; result?: string } | null;
};

export type CreateVisitResponse = {
  visitId: string;
  memoryStatus: string;
};

export type MemoryResponse = {
  answer: string;
  source: string;
};

export const api = {
  updateConsent(patientId: string, granted: boolean): Promise<{ granted: boolean }> {
    return request(`/api/patients/${encodeURIComponent(patientId)}/consent`, {
      method: "PUT",
      body: JSON.stringify({ granted })
    });
  },
  check(patientId: string, payload: CheckPayload): Promise<CheckResponse> {
    return request(`/api/patients/${encodeURIComponent(patientId)}/check`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  createVisit(patientId: string, payload: CreateVisitPayload): Promise<CreateVisitResponse> {
    return request(`/api/patients/${encodeURIComponent(patientId)}/visits`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  updateMedicine(
    medicineId: string,
    patch: { status?: MedicineStatus; dose?: string }
  ): Promise<{ id: string }> {
    return request(`/api/medicines/${encodeURIComponent(medicineId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
  },
  getSummary(patientId: string, reason: string): Promise<SummaryResult> {
    return request(`/api/patients/${encodeURIComponent(patientId)}/summary`, {
      method: "POST",
      body: JSON.stringify({ reason })
    });
  },
  askMemory(patientId: string, question: string): Promise<MemoryResponse> {
    return request(`/api/patients/${encodeURIComponent(patientId)}/memory`, {
      method: "POST",
      body: JSON.stringify({ question })
    });
  },
  deleteHistory(patientId: string): Promise<{ deleted: boolean }> {
    return request(`/api/patients/${encodeURIComponent(patientId)}/history`, {
      method: "DELETE"
    });
  }
};
