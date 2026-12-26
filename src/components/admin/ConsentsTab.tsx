"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Doctor, Patient } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError, type ErrorCopy } from "@/lib/client/notify";
import { Badge, Card, EmptyState, Switch } from "@/components/ui/primitives";

type ConsentRow = { patientId: string; doctorId: string; granted: boolean };

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

export function ConsentsTab({
  patients,
  doctors,
  consents,
  copy,
  errors
}: {
  patients: Patient[];
  doctors: Doctor[];
  consents: ConsentRow[];
  copy: AppConfig["pages"]["admin"]["consents"];
  errors: ErrorCopy;
}) {
  const router = useRouter();
  const [patientId, setPatientId] = useState(patients[0]?.id ?? "");
  const [grantedByKey, setGrantedByKey] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      consents.map((consent) => [
        `${consent.patientId}:${consent.doctorId}`,
        consent.granted
      ])
    )
  );
  const [busyDoctorId, setBusyDoctorId] = useState<string | null>(null);

  const patient = useMemo(
    () => patients.find((candidate) => candidate.id === patientId) ?? null,
    [patients, patientId]
  );

  async function toggle(doctor: Doctor) {
    if (!patient) return;
    const key = `${patient.id}:${doctor.id}`;
    const next = !(grantedByKey[key] ?? false);
    setBusyDoctorId(doctor.id);
    try {
      const stored = await api.setAdminConsent({
        patientId: patient.id,
        doctorId: doctor.id,
        granted: next
      });
      setGrantedByKey((current) => ({ ...current, [key]: stored.granted }));
      toast.success(
        fill(stored.granted ? copy.grantedToast : copy.revokedToast, {
          patient: patient.name,
          doctor: doctor.name
        })
      );
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setBusyDoctorId(null);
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
      {patients.length === 0 || !patient || doctors.length === 0 ? (
        <EmptyState>{copy.description}</EmptyState>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{copy.doctorLabel}</th>
                <th>{copy.grantedLabel}</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((doctor) => {
                const granted = grantedByKey[`${patient.id}:${doctor.id}`] ?? false;
                return (
                  <tr key={doctor.id}>
                    <td>
                      <strong>{doctor.name}</strong>{" "}
                      <code style={{ fontSize: "0.8rem", color: "var(--ink-secondary)" }}>
                        {doctor.department}
                      </code>
                      {!doctor.approved ? (
                        <>
                          {" "}
                          <Badge variant="warning">{copy.revokedLabel}</Badge>
                        </>
                      ) : null}
                    </td>
                    <td>
                      <div className="inline-actions">
                        <Switch
                          checked={granted}
                          disabled={busyDoctorId === doctor.id || !doctor.approved}
                          ariaLabel={`${copy.grantedLabel}: ${patient.name} → ${doctor.name}`}
                          onToggle={() => toggle(doctor)}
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
