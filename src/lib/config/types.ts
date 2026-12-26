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
  /** Null until the patient completes their own profile (Phase 4). */
  age: number | null;
  /** Null until the patient completes their own profile (Phase 4). */
  sex: string | null;
  summary: string;
  space: string;
  /** Google sign-in identity for patient accounts; null for seeded rows. */
  email: string | null;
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

export type ApprovalRequestKind = "access" | "record";
export type ApprovalRequestStatus = "pending" | "approved" | "rejected";

/** Patient-approved access or record request (Phase 4). */
export type ApprovalRequest = {
  id: string;
  patientId: string;
  hospitalId: string;
  doctorId: string | null;
  kind: ApprovalRequestKind;
  status: ApprovalRequestStatus;
  payload: Record<string, unknown>;
  createdAt: string;
  decidedAt: string | null;
  patientName?: string;
  hospitalName?: string;
};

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

export type MemoryProvider = "geniffy" | "demo" | "unavailable";

export type MemoryBriefingPart = {
  title?: string | null;
  text: string;
  meta?: string | null;
};

export type MemoryState = {
  status: string | null;
  focus: string | null;
  goal: string | null;
  nextSteps: string[];
  updatedAt: string | null;
};

export type MemoryFact = {
  text: string;
  date: string | null;
  kind: string | null;
};

export type MemoryBriefing = {
  provider: MemoryProvider;
  text: string;
  now: MemoryState | null;
  last: MemoryBriefingPart | null;
  facts: MemoryFact[];
  episodes: MemoryBriefingPart[];
  lessons: MemoryBriefingPart[];
  intentions: MemoryBriefingPart[];
  updatedAt?: string | null;
  updating?: boolean;
};

export type MemoryCitation = {
  text: string;
  date?: string | null;
  title?: string | null;
  kind?: string | null;
};

export type MemoryProfileItem = {
  text: string;
  since?: string | null;
  clash?: boolean;
};

export type MemoryProfile = {
  provider: MemoryProvider;
  lasting: MemoryProfileItem[];
  current: MemoryProfileItem[];
  clashes: MemoryProfileItem[];
  memoryCount: number;
};

export type SummaryResult = {
  cue: string;
  briefing: BriefingLine[];
  alerts: Alert[];
  readSeconds: number;
  source: string;
  memory?: MemoryBriefing;
  suggestedQuestions?: string[];
};
