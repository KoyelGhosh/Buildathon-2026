"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Hospital } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";
import { Card, EmptyState } from "@/components/ui/primitives";

export function PatientHospitalsList({
  hospitals,
  copy,
  errors
}: {
  hospitals: Hospital[];
  copy: AppConfig["pages"]["patientPortal"]["hospitals"];
  errors: AppConfig["common"]["errors"];
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  async function revoke(hospital: Hospital) {
    setPending(hospital.id);
    try {
      await api.revokePatientConsent(hospital.id);
      toast.success(copy.revokedToast.replace("{hospital}", hospital.name));
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setPending(null);
    }
  }

  if (hospitals.length === 0) {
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
            {hospitals.map((hospital) => (
              <tr key={hospital.id}>
                <td>
                  <strong>{hospital.name}</strong>
                </td>
                <td>
                  <code>{hospital.code}</code>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    disabled={pending === hospital.id}
                    onClick={() => revoke(hospital)}
                  >
                    {pending === hospital.id ? copy.revokingButton : copy.revokeButton}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
