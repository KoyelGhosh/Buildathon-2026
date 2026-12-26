"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Doctor } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";
import { Badge, Card, EmptyState, Switch } from "@/components/ui/primitives";

export function PatientDoctorsList({
  doctors,
  consents,
  copy,
  errors
}: {
  doctors: Doctor[];
  consents: Record<string, boolean>;
  copy: AppConfig["pages"]["patientPortal"]["doctors"];
  errors: AppConfig["common"]["errors"];
}) {
  const router = useRouter();
  const [granted, setGranted] = useState<Record<string, boolean>>(consents);
  const [pending, setPending] = useState<string | null>(null);

  async function toggle(doctor: Doctor) {
    const next = !(granted[doctor.id] ?? false);
    setPending(doctor.id);
    try {
      const stored = await api.setOwnConsent(doctor.id, next);
      setGranted((current) => ({ ...current, [doctor.id]: stored.granted }));
      toast.success(
        (stored.granted ? copy.grantedToast : copy.revokedToast).replace(
          "{doctor}",
          doctor.name
        )
      );
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setPending(null);
    }
  }

  if (doctors.length === 0) {
    return (
      <Card scroll="zoom-in">
        <EmptyState>
          <strong>{copy.emptyTitle}</strong>
          <div>{copy.emptyBody}</div>
        </EmptyState>
      </Card>
    );
  }

  return (
    <Card scroll="zoom-in">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {copy.headers.map((header) => (
                <th key={header}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {doctors.map((doctor) => {
              const isGranted = granted[doctor.id] ?? false;
              return (
                <tr key={doctor.id}>
                  <td>
                    <strong>{doctor.name}</strong>
                  </td>
                  <td>{doctor.department}</td>
                  <td>
                    <div className="inline-actions">
                      <Switch
                        checked={isGranted}
                        disabled={pending === doctor.id}
                        ariaLabel={`${copy.titleEmphasis}: ${doctor.name}`}
                        onToggle={() => toggle(doctor)}
                      />
                      <Badge variant={isGranted ? "success" : "default"}>
                        {isGranted ? copy.grantedLabel : copy.revokedLabel}
                      </Badge>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
