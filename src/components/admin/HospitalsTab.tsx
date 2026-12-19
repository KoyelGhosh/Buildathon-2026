"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Hospital } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError, type ErrorCopy } from "@/lib/client/notify";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { PendingHospitals } from "@/components/admin/PendingHospitals";

type PendingHospital = {
  id: string;
  name: string;
  code: string;
  doctorId: string | null;
  doctorName: string | null;
  doctorEmail: string | null;
};

type AdminCopy = AppConfig["pages"]["admin"];

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

export function HospitalsTab({
  hospitals,
  pending,
  copy,
  errors
}: {
  hospitals: Hospital[];
  pending: PendingHospital[];
  copy: AdminCopy;
  errors: ErrorCopy;
}) {
  const router = useRouter();
  const section = copy.hospitals;
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  async function save(event: FormEvent<HTMLFormElement>, hospital: Hospital) {
    event.preventDefault();
    setBusyId(hospital.id);
    const form = new FormData(event.currentTarget);
    try {
      const updated = await api.updateHospital(hospital.id, {
        name: String(form.get("name") ?? ""),
        code: String(form.get("code") ?? "")
      });
      toast.success(fill(section.savedToast, { name: updated.name }));
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setBusyId(null);
    }
  }

  async function setApproved(hospital: Hospital, approved: boolean) {
    setBusyId(hospital.id);
    try {
      const updated = await api.updateHospital(hospital.id, { approved });
      toast.success(fill(section.savedToast, { name: updated.name }));
      setConfirmRevokeId(null);
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <PendingHospitals hospitals={pending} copy={copy} />

      <Card scroll="zoom-in" className="section-gap">
        <div className="card-header">
          <h2 className="card-title">{section.allTitle}</h2>
          <p className="card-desc">{section.allDescription}</p>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {section.headers.map((header) => (
                  <th key={header}>{header}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {hospitals.length === 0 ? (
                <tr>
                  <td colSpan={section.headers.length}>
                    <EmptyState>{section.allDescription}</EmptyState>
                  </td>
                </tr>
              ) : (
                hospitals.map((hospital) => {
                  const busy = busyId === hospital.id;
                  return (
                    <tr key={hospital.id}>
                      <td>
                        <code>{hospital.id}</code>
                      </td>
                      <td colSpan={4}>
                        <form
                          className="inline-actions"
                          onSubmit={(event) => save(event, hospital)}
                        >
                          <input
                            className="input"
                            name="name"
                            defaultValue={hospital.name}
                            aria-label={section.nameLabel}
                            disabled={busy}
                          />
                          <input
                            className="input"
                            name="code"
                            defaultValue={hospital.code}
                            aria-label={section.codeLabel}
                            disabled={busy}
                          />
                          <Badge variant={hospital.approved ? "success" : "warning"}>
                            {hospital.approved ? section.approvedLabel : section.pendingLabel}
                          </Badge>
                          <button
                            type="submit"
                            className="btn btn-sm btn-outline"
                            disabled={busy}
                          >
                            {busy ? section.savingButton : section.saveButton}
                          </button>
                          {hospital.approved ? (
                            confirmRevokeId === hospital.id ? (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-danger"
                                  disabled={busy}
                                  onClick={() => setApproved(hospital, false)}
                                >
                                  {section.confirmRevokeButton}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline"
                                  disabled={busy}
                                  onClick={() => setConfirmRevokeId(null)}
                                >
                                  {section.cancelButton}
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline"
                                disabled={busy}
                                onClick={() => setConfirmRevokeId(hospital.id)}
                              >
                                {section.revokeButton}
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              disabled={busy}
                              onClick={() => setApproved(hospital, true)}
                            >
                              {section.restoreButton}
                            </button>
                          )}
                        </form>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
