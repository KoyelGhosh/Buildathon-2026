import type {
  Alert,
  Allergy,
  ApprovalRequest,
  DiagnosticTest,
  Doctor,
  Hospital,
  Medicine,
  MedicineStatus,
  MemoryBriefingPart,
  MemoryCitation,
  Patient,
  PatientRecordSet,
  SummaryResult,
  Visit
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

async function request<T>(
  url: string,
  init?: RequestInit,
  options?: { silent?: boolean }
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: {
      "content-type": "application/json",
      ...(options?.silent ? { "x-mycuresync-silent": "1" } : {}),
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
  doctorId: string;
  date: string;
  reason: string;
  diagnosis: string;
  medicine: { name: string; dose: string; status: MedicineStatus } | null;
  allergies: string[];
  test: { name: string; result?: string } | null;
};

export type CreateVisitResponse = {
  requestId: string;
  status: string;
};

export type RequestAccessResponse = {
  requestId: string;
  status: string;
};

export type DecideRequestResponse = {
  status: string;
  kind?: string;
  memoryStatus?: string;
};

export type MemoryResponse = {
  answer: string;
  source: string;
  citations?: MemoryCitation[];
  why?: string | null;
  clash?: boolean;
  interpretation?: string;
  suggestions?: string[];
  related?: MemoryBriefingPart[];
};

export const api = {
  registerHospital(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ id: string; name: string; code: string; approved: boolean }> {
    return request("/api/auth/register-hospital", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  requestAccess(patientId: string): Promise<RequestAccessResponse> {
    return request(`/api/patients/${encodeURIComponent(patientId)}/consent-requests`, {
      method: "POST"
    });
  },
  check(
    patientId: string,
    payload: CheckPayload,
    options?: { silent?: boolean }
  ): Promise<CheckResponse> {
    return request(
      `/api/patients/${encodeURIComponent(patientId)}/check`,
      {
        method: "POST",
        body: JSON.stringify(payload)
      },
      options
    );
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
  ): Promise<{ id: string; memoryStatus?: string }> {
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
  markIntention(
    patientId: string,
    intentionId: number,
    status: "done" | "dropped"
  ): Promise<{ ok: boolean }> {
    return request(`/api/patients/${encodeURIComponent(patientId)}/memory/intention`, {
      method: "POST",
      body: JSON.stringify({ id: intentionId, status })
    });
  },
  markOwnIntention(
    intentionId: number,
    status: "done" | "dropped"
  ): Promise<{ ok: boolean }> {
    return request("/api/patient/memory/intention", {
      method: "POST",
      body: JSON.stringify({ id: intentionId, status })
    });
  },
  askMemory(patientId: string, question: string): Promise<MemoryResponse> {
    return request(`/api/patients/${encodeURIComponent(patientId)}/memory`, {
      method: "POST",
      body: JSON.stringify({ question })
    });
  },
  deleteHistory(patientId: string): Promise<{
    deleted: boolean;
    memoryErased?: boolean;
    memoryStatus?: string;
  }> {
    return request(`/api/patients/${encodeURIComponent(patientId)}/history`, {
      method: "DELETE"
    });
  },
  approveHospital(
    hospitalId: string,
    name: string
  ): Promise<{ id: string; name: string; code: string; approved: boolean }> {
    return request(`/api/admin/hospitals/${encodeURIComponent(hospitalId)}/approve`, {
      method: "POST",
      body: JSON.stringify({ name })
    });
  },
  rejectHospital(hospitalId: string): Promise<{ id: string; rejected: boolean }> {
    return request(`/api/admin/hospitals/${encodeURIComponent(hospitalId)}/reject`, {
      method: "POST"
    });
  },
  updateHospital(
    hospitalId: string,
    patch: { name?: string; code?: string; approved?: boolean }
  ): Promise<Hospital> {
    return request(`/api/admin/hospitals/${encodeURIComponent(hospitalId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
  },
  createDoctor(input: {
    name: string;
    email: string;
    hospitalId: string;
    department: string;
    role?: "doctor" | "admin";
  }): Promise<Doctor> {
    return request("/api/admin/doctors", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  updateDoctor(
    doctorId: string,
    patch: {
      name?: string;
      email?: string;
      hospitalId?: string;
      department?: string;
      role?: "doctor" | "admin";
    }
  ): Promise<Doctor> {
    return request(`/api/admin/doctors/${encodeURIComponent(doctorId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
  },
  deleteDoctor(doctorId: string): Promise<{ deleted: boolean }> {
    return request(`/api/admin/doctors/${encodeURIComponent(doctorId)}`, {
      method: "DELETE"
    });
  },
  createHospitalDoctor(input: {
    name: string;
    email: string;
    department: string;
  }): Promise<Doctor> {
    return request("/api/hospital/doctors", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  updateHospitalDoctor(
    doctorId: string,
    patch: { name?: string; email?: string; department?: string }
  ): Promise<Doctor> {
    return request(`/api/hospital/doctors/${encodeURIComponent(doctorId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
  },
  deleteHospitalDoctor(doctorId: string): Promise<{ deleted: boolean }> {
    return request(`/api/hospital/doctors/${encodeURIComponent(doctorId)}`, {
      method: "DELETE"
    });
  },
  createPatient(input: {
    name: string;
    age: number;
    sex: string;
    summary?: string;
    createdAt?: string;
  }): Promise<Patient> {
    return request("/api/admin/patients", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  updatePatient(
    patientId: string,
    patch: { name?: string; age?: number; sex?: string; summary?: string }
  ): Promise<Patient> {
    return request(`/api/admin/patients/${encodeURIComponent(patientId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
  },
  deletePatient(patientId: string): Promise<{ deleted: boolean }> {
    return request(`/api/admin/patients/${encodeURIComponent(patientId)}`, {
      method: "DELETE"
    });
  },
  setAdminConsent(input: {
    patientId: string;
    hospitalId: string;
    granted: boolean;
  }): Promise<{ patientId: string; hospitalId: string; granted: boolean }> {
    return request("/api/admin/consents", {
      method: "PUT",
      body: JSON.stringify(input)
    });
  },
  getAdminClinical(patientId: string): Promise<PatientRecordSet> {
    return request(`/api/admin/patients/${encodeURIComponent(patientId)}/clinical`);
  },
  addAllergy(
    patientId: string,
    input: { name: string; severity?: string; recordedAt: string }
  ): Promise<Allergy> {
    return request(`/api/admin/patients/${encodeURIComponent(patientId)}/allergies`, {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  deleteAllergy(allergyId: string): Promise<{ deleted: boolean }> {
    return request(`/api/admin/allergies/${encodeURIComponent(allergyId)}`, {
      method: "DELETE"
    });
  },
  addTest(
    patientId: string,
    input: {
      visitId: string;
      name: string;
      date: string;
      result?: string;
      status?: "ordered" | "completed";
    }
  ): Promise<DiagnosticTest> {
    return request(`/api/admin/patients/${encodeURIComponent(patientId)}/tests`, {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  updateTest(
    testId: string,
    patch: {
      name?: string;
      date?: string;
      result?: string;
      status?: "ordered" | "completed";
    }
  ): Promise<DiagnosticTest> {
    return request(`/api/admin/tests/${encodeURIComponent(testId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
  },
  deleteTest(testId: string): Promise<{ deleted: boolean }> {
    return request(`/api/admin/tests/${encodeURIComponent(testId)}`, {
      method: "DELETE"
    });
  },
  deleteVisit(visitId: string): Promise<{ deleted: boolean }> {
    return request(`/api/admin/visits/${encodeURIComponent(visitId)}`, {
      method: "DELETE"
    });
  },
  deleteMedicine(medicineId: string): Promise<{ deleted: boolean }> {
    return request(`/api/admin/medicines/${encodeURIComponent(medicineId)}`, {
      method: "DELETE"
    });
  },
  // Phase 4: patient portal (own row only).
  getPatientMe(): Promise<{ patient: Patient }> {
    return request("/api/patient/me");
  },
  updatePatientProfile(patch: {
    name?: string;
    age?: number;
    sex?: string;
    summary?: string;
  }): Promise<{ patient: Patient }> {
    return request("/api/patient/me", {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
  },
  getPatientRequests(): Promise<{ requests: ApprovalRequest[] }> {
    return request("/api/patient/requests");
  },
  decideRequest(
    requestId: string,
    decision: "approve" | "reject"
  ): Promise<DecideRequestResponse> {
    return request(`/api/patient/requests/${encodeURIComponent(requestId)}/decide`, {
      method: "POST",
      body: JSON.stringify({ decision })
    });
  },
  getPatientConsents(): Promise<{ hospitals: Hospital[] }> {
    return request("/api/patient/consents");
  },
  revokePatientConsent(hospitalId: string): Promise<{ granted: boolean }> {
    return request(`/api/patient/consents/${encodeURIComponent(hospitalId)}`, {
      method: "DELETE"
    });
  },
  getOwnSummary(reason: string): Promise<SummaryResult> {
    return request("/api/patient/summary", {
      method: "POST",
      body: JSON.stringify({ reason })
    });
  },
  askOwnMemory(question: string): Promise<MemoryResponse> {
    return request("/api/patient/memory", {
      method: "POST",
      body: JSON.stringify({ question })
    });
  },
  // Phase 4: hospital-side request tracking.
  getHospitalRequests(): Promise<{ requests: ApprovalRequest[] }> {
    return request("/api/hospital/requests");
  }
};

export type { Doctor, Hospital, Medicine, Patient, Visit };
