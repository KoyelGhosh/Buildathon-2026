import type {
  Alert,
  Allergy,
  DiagnosticTest,
  Doctor,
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
  date?: string;
  hospitalName?: string;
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
  hospitalName: string;
  date: string;
  reason: string;
  diagnosis: string;
  medicine: { name: string; dose: string; status: MedicineStatus } | null;
  allergies: string[];
  test: { name: string; result?: string } | null;
};

export type CreateVisitResponse = {
  visit: Visit;
  medicine: Medicine | null;
  allergies: Allergy[];
  test: DiagnosticTest | null;
  memoryStatus?: string;
};

export type VisitPatch = {
  date?: string;
  reason?: string;
  diagnosis?: string;
  doctorId?: string;
  hospitalName?: string;
};

export type Pagination = {
  limit: number;
  offset: number;
  total: number;
  hasMore: boolean;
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

export type DoctorRegistrationResponse = {
  id: string;
  name: string;
  email: string;
  department: string;
  role: string;
  approved: boolean;
};

export type PatientRegistrationResponse = {
  id: string;
  name: string;
  email: string | null;
};

export const api = {
  // Public patient self-registration.
  registerPatient(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<PatientRegistrationResponse> {
    return request("/api/auth/register-patient", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },

  // Public doctor self-registration.
  registerDoctor(input: {
    name: string;
    email: string;
    department: string;
    password: string;
  }): Promise<DoctorRegistrationResponse> {
    return request("/api/auth/register-doctor", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },

  // Doctor viewer (read-only, consent-gated).
  listPatients(params?: { limit?: number; offset?: number }): Promise<{
    patients: (Patient & { consent: boolean })[];
    pagination: Pagination;
  }> {
    const query = new URLSearchParams();
    if (params?.limit !== undefined) query.set("limit", String(params.limit));
    if (params?.offset !== undefined) query.set("offset", String(params.offset));
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return request(`/api/patients${suffix}`);
  },
  getPatient(patientId: string): Promise<{
    patient: Patient;
    consent: boolean;
    records: PatientRecordSet | null;
  }> {
    return request(`/api/patients/${encodeURIComponent(patientId)}`);
  },
  getPatientVisits(
    patientId: string,
    params?: { limit?: number; offset?: number }
  ): Promise<{ visits: Visit[]; pagination: Pagination }> {
    const query = new URLSearchParams();
    if (params?.limit !== undefined) query.set("limit", String(params.limit));
    if (params?.offset !== undefined) query.set("offset", String(params.offset));
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return request(`/api/patients/${encodeURIComponent(patientId)}/visits${suffix}`);
  },

  // Patient portal (own record only).
  getPatientMe(): Promise<{ patient: Patient }> {
    return request("/api/patient/me");
  },
  updatePatientProfile(patch: {
    name?: string;
    age?: number;
    sex?: string;
    summary?: string;
    doctorId?: string;
  }): Promise<{ patient: Patient }> {
    return request("/api/patient/me", {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
  },
  getOwnDoctors(): Promise<{ doctors: Doctor[] }> {
    return request("/api/patient/doctors");
  },
  getOwnConsents(): Promise<{ doctors: Doctor[] }> {
    return request("/api/patient/consents");
  },
  setOwnConsent(doctorId: string, granted: boolean): Promise<{
    doctorId: string;
    granted: boolean;
  }> {
    return request("/api/patient/consents", {
      method: "PUT",
      body: JSON.stringify({ doctorId, granted })
    });
  },
  revokeOwnConsent(doctorId: string): Promise<{ granted: boolean }> {
    return request(`/api/patient/consents/${encodeURIComponent(doctorId)}`, {
      method: "DELETE"
    });
  },
  check(payload: CheckPayload, options?: { silent?: boolean }): Promise<CheckResponse> {
    return request(
      "/api/patient/check",
      {
        method: "POST",
        body: JSON.stringify(payload)
      },
      options
    );
  },
  createVisit(payload: CreateVisitPayload): Promise<CreateVisitResponse> {
    return request("/api/patient/visits", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  updateVisit(visitId: string, patch: VisitPatch): Promise<Visit & { memoryStatus?: string }> {
    return request(`/api/patient/visits/${encodeURIComponent(visitId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
  },
  deleteVisit(visitId: string): Promise<{ deleted: boolean; memoryStatus?: string }> {
    return request(`/api/patient/visits/${encodeURIComponent(visitId)}`, {
      method: "DELETE"
    });
  },
  updateMedicine(
    medicineId: string,
    patch: { status?: MedicineStatus; dose?: string }
  ): Promise<Medicine & { memoryStatus?: string }> {
    return request(`/api/patient/medicines/${encodeURIComponent(medicineId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
  },
  deleteMedicine(medicineId: string): Promise<{ deleted: boolean; memoryStatus?: string }> {
    return request(`/api/patient/medicines/${encodeURIComponent(medicineId)}`, {
      method: "DELETE"
    });
  },
  addAllergy(input: {
    name: string;
    severity?: string;
    recordedAt: string;
  }): Promise<Allergy> {
    return request("/api/patient/allergies", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  deleteAllergy(allergyId: string): Promise<{ deleted: boolean }> {
    return request(`/api/patient/allergies/${encodeURIComponent(allergyId)}`, {
      method: "DELETE"
    });
  },
  addTest(input: {
    visitId: string;
    name: string;
    date: string;
    result?: string;
    status?: "ordered" | "completed";
  }): Promise<DiagnosticTest> {
    return request("/api/patient/tests", {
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
    return request(`/api/patient/tests/${encodeURIComponent(testId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
  },
  deleteTest(testId: string): Promise<{ deleted: boolean }> {
    return request(`/api/patient/tests/${encodeURIComponent(testId)}`, {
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
  markOwnIntention(
    intentionId: number,
    status: "done" | "dropped"
  ): Promise<{ ok: boolean }> {
    return request("/api/patient/memory/intention", {
      method: "POST",
      body: JSON.stringify({ id: intentionId, status })
    });
  },
  deleteOwnHistory(): Promise<{
    deleted: boolean;
    memoryErased?: boolean;
    memoryStatus?: string;
  }> {
    return request("/api/patient/history", {
      method: "DELETE"
    });
  },

  // Dev-only admin dashboard.
  getAdminDoctors(): Promise<{ doctors: Doctor[] }> {
    return request("/api/admin/doctors");
  },
  createDoctor(input: {
    name: string;
    email: string;
    department: string;
    role?: "doctor" | "admin";
    password: string;
    approved?: boolean;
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
      department?: string;
      role?: "doctor" | "admin";
      password?: string;
      approved?: boolean;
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
  approveDoctor(doctorId: string): Promise<Doctor> {
    return request(`/api/admin/doctors/${encodeURIComponent(doctorId)}/approve`, {
      method: "POST"
    });
  },
  rejectDoctor(doctorId: string): Promise<{ id: string; rejected: boolean }> {
    return request(`/api/admin/doctors/${encodeURIComponent(doctorId)}/reject`, {
      method: "POST"
    });
  },
  getAdminPatients(): Promise<{ patients: Patient[] }> {
    return request("/api/admin/patients");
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
    doctorId: string;
    granted: boolean;
  }): Promise<{ patientId: string; doctorId: string; granted: boolean }> {
    return request("/api/admin/consents", {
      method: "PUT",
      body: JSON.stringify(input)
    });
  },
  getAdminClinical(patientId: string): Promise<PatientRecordSet> {
    return request(`/api/admin/patients/${encodeURIComponent(patientId)}/clinical`);
  },
  addAdminAllergy(
    patientId: string,
    input: { name: string; severity?: string; recordedAt: string }
  ): Promise<Allergy> {
    return request(`/api/admin/patients/${encodeURIComponent(patientId)}/allergies`, {
      method: "POST",
      body: JSON.stringify(input)
    });
  },
  deleteAdminAllergy(allergyId: string): Promise<{ deleted: boolean }> {
    return request(`/api/admin/allergies/${encodeURIComponent(allergyId)}`, {
      method: "DELETE"
    });
  },
  addAdminTest(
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
  updateAdminTest(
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
  deleteAdminTest(testId: string): Promise<{ deleted: boolean }> {
    return request(`/api/admin/tests/${encodeURIComponent(testId)}`, {
      method: "DELETE"
    });
  },
  deleteAdminVisit(visitId: string): Promise<{ deleted: boolean }> {
    return request(`/api/admin/visits/${encodeURIComponent(visitId)}`, {
      method: "DELETE"
    });
  },
  updateAdminMedicine(
    medicineId: string,
    patch: { status?: MedicineStatus; dose?: string }
  ): Promise<Medicine & { memoryStatus?: string }> {
    return request(`/api/admin/medicines/${encodeURIComponent(medicineId)}`, {
      method: "PATCH",
      body: JSON.stringify(patch)
    });
  },
  deleteAdminMedicine(
    medicineId: string
  ): Promise<{ deleted: boolean; memoryStatus?: string }> {
    return request(`/api/admin/medicines/${encodeURIComponent(medicineId)}`, {
      method: "DELETE"
    });
  }
};

export type { Doctor, Medicine, Patient, Visit };
