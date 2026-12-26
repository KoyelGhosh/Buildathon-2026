"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Doctor } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError, type ErrorCopy } from "@/lib/client/notify";
import { Card, EmptyState } from "@/components/ui/primitives";

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

export function PendingDoctors({
  pending,
  copy,
  errors
}: {
  pending: Doctor[];
  copy: AppConfig["pages"]["admin"];
  errors: ErrorCopy;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmRejectId, setConfirmRejectId] = useState<string | null>(null);

  async function approve(doctor: Doctor) {
    setBusyId(doctor.id);
    try {
      await api.approveDoctor(doctor.id);
      toast.success(fill(copy.approvedToast, { name: doctor.name }));
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setBusyId(null);
    }
  }

  async function reject(doctor: Doctor) {
    setBusyId(doctor.id);
    try {
      await api.rejectDoctor(doctor.id);
      toast.success(fill(copy.rejectedToast, { name: doctor.name }));
      setConfirmRejectId(null);
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card scroll="zoom-in">
      <div className="card-header">
        <h2 className="card-title">{copy.tableTitle}</h2>
        <p className="card-desc">{copy.tableDescription}</p>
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
            {pending.length === 0 ? (
              <tr>
                <td colSpan={copy.headers.length}>
                  <EmptyState>
                    <strong>{copy.emptyTitle}</strong>
                    <div>{copy.emptyBody}</div>
                  </EmptyState>
                </td>
              </tr>
            ) : (
              pending.map((doctor) => {
                const busy = busyId === doctor.id;
                return (
                  <tr key={doctor.id}>
                    <td>
                      <code>{doctor.id}</code>
                    </td>
                    <td>
                      <strong>{doctor.name}</strong>
                    </td>
                    <td>{doctor.email}</td>
                    <td>{doctor.department}</td>
                    <td>
                      {confirmRejectId === doctor.id ? (
                        <div className="inline-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            disabled={busy}
                            onClick={() => reject(doctor)}
                          >
                            {busy ? copy.rejectingButton : copy.rejectConfirmButton}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            disabled={busy}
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
                            disabled={busy}
                            onClick={() => approve(doctor)}
                          >
                            {busy ? copy.approvingButton : copy.approveButton}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            disabled={busy}
                            onClick={() => setConfirmRejectId(doctor.id)}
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
