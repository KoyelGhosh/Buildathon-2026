import type {
  Alert,
  Allergy,
  DiagnosticTest,
  Doctor,
  Hospital,
  Medicine,
  MedicineStatus,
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
  }
};

export type { Doctor, Hospital, Medicine, Patient, Visit };
