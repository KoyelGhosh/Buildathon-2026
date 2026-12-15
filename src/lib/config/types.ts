import type siteRaw from "@/data/config.json";

/** Static site content/configuration. This stays in JSON after the DB migration. */
export type AppConfig = typeof siteRaw;

/** Clinical/dynamic records. These live in PostgreSQL (Phase 2), not JSON. */
export type Hospital = {
  id: string;
  name: string;
  code: string;
  approved: boolean;
};

export type Doctor = {
  id: string;
  name: string;
  email: string;
  hospitalId: string;
  department: string;
  role: string;
};

export type Patient = {
  id: string;
  name: string;
  age: number;
  sex: string;
  summary: string;
  space: string;
  createdAt: string;
};

export type Consent = {
  patientId: string;
  hospitalId: string;
  granted: boolean;
};

export type Visit = {
  id: string;
  patientId: string;
  hospitalId: string;
  doctorId: string;
  date: string;
  reason: string;
  diagnosis: string;
  createdAt: string;
};

export type Medicine = {
  id: string;
  patientId: string;
  visitId: string;
  name: string;
  dose: string;
  status: MedicineStatus;
  prescribedAt: string;
  hospitalId: string;
};

export type Allergy = {
  id: string;
  patientId: string;
  name: string;
  severity: string;
  recordedAt: string;
  hospitalId: string;
};

export type DiagnosticTest = {
  id: string;
  patientId: string;
  visitId: string;
  name: string;
  date: string;
  result: string;
  hospitalId: string;
  status: string;
};

export type MedicineStatus = "active" | "stopped";

export type DoctorWithHospital = Doctor & { hospital: Hospital };

export type PatientRecordSet = {
  visits: Visit[];
  medicines: Medicine[];
  allergies: Allergy[];
  tests: DiagnosticTest[];
};

export type Alert = {
  type: "allergy" | "repeatTest";
  severity: "danger" | "warning";
  title: string;
  message: string;
};

export type BriefingLine = {
  label: string;
  text: string;
};

export type SummaryResult = {
  cue: string;
  briefing: BriefingLine[];
  alerts: Alert[];
  readSeconds: number;
  source: string;
};
