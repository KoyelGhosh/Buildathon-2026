"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Hospital, Patient } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError, type ErrorCopy } from "@/lib/client/notify";
import { Badge, Card, EmptyState, Switch } from "@/components/ui/primitives";

type ConsentRow = { patientId: string; hospitalId: string; granted: boolean };

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

export function ConsentsTab({
  patients,
  hospitals,
  consents,
  copy,
  errors
}: {
  patients: Patient[];
  hospitals: Hospital[];
  consents: ConsentRow[];
  copy: AppConfig["pages"]["admin"]["consents"];
  errors: ErrorCopy;
}) {
  const router = useRouter();
  const [patientId, setPatientId] = useState(patients[0]?.id ?? "");
  const [grantedByKey, setGrantedByKey] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      consents.map((consent) => [`${consent.patientId}:${consent.hospitalId}`, consent.granted])
    )
  );
  const [busyHospitalId, setBusyHospitalId] = useState<string | null>(null);

  const patient = useMemo(
    () => patients.find((candidate) => candidate.id === patientId) ?? null,
    [patients, patientId]
  );

  async function toggle(hospital: Hospital) {
    if (!patient) return;
    const key = `${patient.id}:${hospital.id}`;
    const next = !(grantedByKey[key] ?? false);
    setBusyHospitalId(hospital.id);
    try {
      const stored = await api.setAdminConsent({
        patientId: patient.id,
        hospitalId: hospital.id,
        granted: next
      });
      setGrantedByKey((current) => ({ ...current, [key]: stored.granted }));
      toast.success(
        fill(stored.granted ? copy.grantedToast : copy.revokedToast, {
          patient: patient.name,
          hospital: hospital.name
        })
      );
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setBusyHospitalId(null);
    }
  }

  return (
    <Card scroll="zoom-in">
      <div className="card-header">
        <div>
          <h2 className="card-title">{copy.title}</h2>
          <p className="card-desc">{copy.description}</p>
        </div>
        <div className="form-group">
          <label className="label" htmlFor="consent-patient">{copy.patientLabel}</label>
          <select
            className="input"
            id="consent-patient"
            value={patientId}
            onChange={(event) => setPatientId(event.target.value)}
          >
            {patients.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.name} ({candidate.id})
              </option>
            ))}
          </select>
        </div>
      </div>
      {patients.length === 0 || !patient ? (
        <EmptyState>{copy.description}</EmptyState>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{copy.patientLabel}</th>
                <th>{copy.grantedLabel}</th>
              </tr>
            </thead>
            <tbody>
              {hospitals.map((hospital) => {
                const granted = grantedByKey[`${patient.id}:${hospital.id}`] ?? false;
                return (
                  <tr key={hospital.id}>
                    <td>
                      <strong>{hospital.name}</strong>{" "}
                      <code style={{ fontSize: "0.8rem", color: "var(--ink-secondary)" }}>
                        {hospital.id}
                      </code>
                    </td>
                    <td>
                      <div className="inline-actions">
                        <Switch
                          checked={granted}
                          disabled={busyHospitalId === hospital.id}
                          ariaLabel={`${copy.grantedLabel}: ${patient.name} → ${hospital.name}`}
                          onToggle={() => toggle(hospital)}
                        />
                        <Badge variant={granted ? "success" : "default"}>
                          {granted ? copy.grantedLabel : copy.revokedLabel}
                        </Badge>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
