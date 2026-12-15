"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { Card, EmptyState } from "@/components/ui/primitives";

type PendingHospital = {
  id: string;
  name: string;
  code: string;
  doctorId: string | null;
  doctorName: string | null;
  doctorEmail: string | null;
};

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

export function PendingHospitals({
  hospitals,
  copy
}: {
  hospitals: PendingHospital[];
  copy: AppConfig["pages"]["admin"];
}) {
  const router = useRouter();
  const [names, setNames] = useState<Record<string, string>>(() =>
    Object.fromEntries(hospitals.map((hospital) => [hospital.id, hospital.name]))
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmRejectId, setConfirmRejectId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);

  async function approve(hospital: PendingHospital) {
    setBusyId(hospital.id);
    try {
      const approved = await api.approveHospital(hospital.id, names[hospital.id] ?? hospital.name);
      toast.success(fill(copy.approvedToast, { name: approved.name }));
      router.refresh();
    } catch {
      toast.error(copy.approveErrorToast);
    } finally {
      setBusyId(null);
    }
  }

  async function reject(hospital: PendingHospital) {
    setRejectingId(hospital.id);
    try {
      await api.rejectHospital(hospital.id);
      toast.success(fill(copy.rejectedToast, { name: hospital.name }));
      setConfirmRejectId(null);
      router.refresh();
    } catch {
      toast.error(copy.rejectErrorToast);
    } finally {
      setRejectingId(null);
    }
  }

  return (
    <Card scroll="zoom-in">
      <div className="card-header">
        <div>
          <h2 className="card-title">{copy.tableTitle}</h2>
          <p className="card-desc">{copy.tableDescription}</p>
        </div>
      </div>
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
            {hospitals.length === 0 ? (
              <tr>
                <td colSpan={copy.headers.length}>
                  <EmptyState>
                    <strong>{copy.emptyTitle}</strong>
                    <div>{copy.emptyBody}</div>
                  </EmptyState>
                </td>
              </tr>
            ) : (
              hospitals.map((hospital) => {
                const name = names[hospital.id] ?? hospital.name;
                const busy = busyId === hospital.id;
                const rejecting = rejectingId === hospital.id;
                return (
                  <tr key={hospital.id}>
                    <td>
                      <code>{hospital.id}</code>
                    </td>
                    <td>
                      <input
                        className="input"
                        value={name}
                        disabled={busy}
                        aria-label={copy.nameLabel}
                        onChange={(event) =>
                          setNames((current) => ({ ...current, [hospital.id]: event.target.value }))
                        }
                      />
                    </td>
                    <td>
                      <code>{hospital.code}</code>
                    </td>
                    <td>
                      {hospital.doctorName || hospital.doctorEmail ? (
                        <>
                          <strong>{hospital.doctorName ?? copy.noDoctor}</strong>
                          {hospital.doctorEmail ? (
                            <div style={{ fontSize: "0.875rem", color: "var(--ink-secondary)" }}>
                              {hospital.doctorEmail}
                            </div>
                          ) : null}
                        </>
                      ) : (
                        copy.noDoctor
                      )}
                    </td>
                    <td>
                      {confirmRejectId === hospital.id ? (
                        <div className="inline-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            disabled={rejecting}
                            onClick={() => reject(hospital)}
                          >
                            {rejecting ? copy.rejectingButton : copy.rejectConfirmButton}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            disabled={rejecting}
                            onClick={() => setConfirmRejectId(null)}
                          >
                            {copy.cancelButton}
                          </button>
                        </div>
                      ) : (
                        <div className="inline-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            disabled={busy || rejecting || name.trim().length < 2}
                            onClick={() => approve(hospital)}
                          >
                            {busy ? copy.approvingButton : copy.approveButton}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            disabled={busy || rejecting}
                            onClick={() => setConfirmRejectId(hospital.id)}
                          >
                            {copy.rejectButton}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
