import type siteRaw from "@/data/config.json";
import type demoRaw from "@/data/demo_data_config.json";

/** Static site content/configuration. This stays in JSON after the DB migration. */
export type AppConfig = typeof siteRaw;

/** Temporary DB-backed demo data. This file is removed once repositories use Neon. */
export type DemoData = typeof demoRaw;

export type Hospital = DemoData["hospitals"][number];
export type Doctor = DemoData["doctors"][number];
export type Patient = DemoData["patients"][number];
export type Consent = DemoData["consents"][number];
export type Visit = DemoData["visits"][number];
export type Medicine = DemoData["medicines"][number];
export type Allergy = DemoData["allergies"][number];
export type DiagnosticTest = DemoData["tests"][number];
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
