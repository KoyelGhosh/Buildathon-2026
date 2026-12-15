import type raw from "@/data/demo_data_config.json";

export type AppConfig = typeof raw;
export type Hospital = AppConfig["hospitals"][number];
export type Doctor = AppConfig["doctors"][number];
export type Patient = AppConfig["patients"][number];
export type Consent = AppConfig["consents"][number];
export type Visit = AppConfig["visits"][number];
export type Medicine = AppConfig["medicines"][number];
export type Allergy = AppConfig["allergies"][number];
export type DiagnosticTest = AppConfig["tests"][number];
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
