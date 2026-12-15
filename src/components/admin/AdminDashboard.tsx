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
  copy,
  errors
}: {
  hospitals: Hospital[];
  pending: PendingHospital[];
  doctors: Doctor[];
  patients: Patient[];
  consents: ConsentRow[];
  consentedPatients: Patient[];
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
