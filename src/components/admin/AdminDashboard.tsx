"use client";

import { useState } from "react";
import type { AppConfig, Doctor, Hospital, Patient } from "@/lib/config/types";
import type { ErrorCopy } from "@/lib/client/notify";
import { HospitalsTab } from "@/components/admin/HospitalsTab";
import { DoctorsTab } from "@/components/admin/DoctorsTab";
import { PatientsTab } from "@/components/admin/PatientsTab";
import { ConsentsTab } from "@/components/admin/ConsentsTab";
import { ClinicalPanel, type ClinicalMode } from "@/components/admin/ClinicalPanel";

type PendingHospital = {
  id: string;
  name: string;
  code: string;
  doctorId: string | null;
  doctorName: string | null;
  doctorEmail: string | null;
};

type ConsentRow = { patientId: string; hospitalId: string; granted: boolean };

type TabKey = "hospitals" | "doctors" | "patients" | "consents" | ClinicalMode;

export function AdminDashboard({
  hospitals,
  pending,
  doctors,
  patients,
  consents,
  consentedPatients,
  memoryUsage,
  copy,
  errors
}: {
  hospitals: Hospital[];
  pending: PendingHospital[];
  doctors: Doctor[];
  patients: Patient[];
  consents: ConsentRow[];
  consentedPatients: Patient[];
  memoryUsage: {
    plan: string;
    trial: boolean;
    answers: number;
    includedAnswers: number;
    waitingTokens: number;
    learnedTokens: number;
    includedTokens: number;
    periodEnd: string | null;
    state: string;
  } | null;
  copy: AppConfig["pages"]["admin"];
  errors: ErrorCopy;
}) {
  const [tab, setTab] = useState<TabKey>("hospitals");

  const tabs: { key: TabKey; label: string }[] = [
    { key: "hospitals", label: copy.tabs.hospitals },
    { key: "doctors", label: copy.tabs.doctors },
    { key: "patients", label: copy.tabs.patients },
    { key: "consents", label: copy.tabs.consents },
    { key: "visits", label: copy.tabs.visits },
    { key: "medicines", label: copy.tabs.medicines },
    { key: "allergies", label: copy.tabs.allergies },
    { key: "tests", label: copy.tabs.tests }
  ];

  return (
    <>
      {memoryUsage ? (
        <div className="card no-print" style={{ marginBottom: "1.25rem" }}>
          <div className="card-header">
            <h2 className="card-title">{copy.usage.title}</h2>
            <p className="card-desc">{copy.usage.description}</p>
          </div>
          <div className="card-body">
            <div className="inline-actions" style={{ flexWrap: "wrap", gap: "0.75rem" }}>
              <span className="badge">{copy.usage.plan}: {memoryUsage.plan}{memoryUsage.trial ? " (trial)" : ""}</span>
              <span className="badge">{copy.usage.answers}: {memoryUsage.answers} / {memoryUsage.includedAnswers}</span>
              <span className="badge">{copy.usage.waiting}: {memoryUsage.waitingTokens.toLocaleString()} tokens</span>
              <span className="badge">{copy.usage.state}: {memoryUsage.state}</span>
              {memoryUsage.periodEnd ? (
                <span className="badge">{copy.usage.resets}: {memoryUsage.periodEnd.slice(0, 10)}</span>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
      <div className="inline-actions" role="tablist" aria-label={copy.badge} style={{ flexWrap: "wrap", marginBottom: "1.25rem" }}>
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`btn btn-sm ${tab === item.key ? "btn-primary" : "btn-outline"}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "hospitals" ? (
        <HospitalsTab hospitals={hospitals} pending={pending} copy={copy} errors={errors} />
      ) : tab === "doctors" ? (
        <DoctorsTab doctors={doctors} hospitals={hospitals} copy={copy.doctors} errors={errors} />
      ) : tab === "patients" ? (
        <PatientsTab patients={patients} copy={copy.patients} errors={errors} />
      ) : tab === "consents" ? (
        <ConsentsTab patients={patients} hospitals={hospitals} consents={consents} copy={copy.consents} errors={errors} />
      ) : (
        <ClinicalPanel mode={tab} patients={consentedPatients} copy={copy.clinical} errors={errors} />
      )}
    </>
  );
}
