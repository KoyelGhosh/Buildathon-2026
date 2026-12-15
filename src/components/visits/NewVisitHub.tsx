"use client";

import { useState } from "react";
import type { AppConfig } from "@/lib/config/types";
import { VisitForm } from "@/components/visits/VisitForm";
import { Card, EmptyState } from "@/components/ui/primitives";

type HubPatient = { id: string; name: string; age: number | null };

export function NewVisitHub({
  patients,
  doctors,
  hospitalName,
  copy,
  hubCopy,
  common,
  features
}: {
  patients: HubPatient[];
  doctors: { id: string; name: string }[];
  hospitalName: string;
  copy: AppConfig["pages"]["newVisit"];
  hubCopy: AppConfig["pages"]["newVisitHub"];
  common: AppConfig["common"];
  features: AppConfig["features"];
}) {
  const [patientId, setPatientId] = useState(patients[0]?.id ?? "");
  const patient = patients.find((candidate) => candidate.id === patientId) ?? null;

  if (patients.length === 0 || !patient) {
    return (
      <Card scroll="zoom-in">
        <EmptyState>
          <strong>{hubCopy.emptyTitle}</strong>
          <div>{hubCopy.emptyBody}</div>
        </EmptyState>
      </Card>
    );
  }

  return (
    <>
      <Card scroll="zoom-in">
        <div className="card-body">
          <div className="form-group">
            <label className="label" htmlFor="new-visit-patient">{hubCopy.patientLabel}</label>
            <select
              className="input"
              id="new-visit-patient"
              value={patientId}
              onChange={(event) => setPatientId(event.target.value)}
            >
              {patients.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.id} · {candidate.name} ({candidate.age ?? "—"})
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>
      <VisitForm
        key={patient.id}
        patient={patient}
        doctors={doctors}
        hospitalName={hospitalName}
        copy={copy}
        common={common}
        features={features}
      />
    </>
  );
}
