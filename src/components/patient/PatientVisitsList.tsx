"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Visit } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";

type ClinicalCopy = AppConfig["pages"]["patientPortal"]["clinical"];

export function PatientVisitsList({
  visits,
  doctors,
  copy,
  common,
  savedToast,
  deletedToast
}: {
  visits: Visit[];
  doctors: { id: string; name: string; department?: string }[];
  copy: ClinicalCopy["visits"];
  common: AppConfig["common"];
  savedToast: string;
  deletedToast: string;
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const doctorName = (id: string) =>
    doctors.find((doctor) => doctor.id === id)?.name ?? id;

  async function save(event: FormEvent<HTMLFormElement>, visit: Visit) {
    event.preventDefault();
    setPending(visit.id);
    const form = new FormData(event.currentTarget);
    try {
      const result = await api.updateVisit(visit.id, {
        date: String(form.get("date") ?? ""),
        hospitalName: String(form.get("hospitalName") ?? "").trim(),
        doctorId: String(form.get("doctorId") ?? ""),
        reason: String(form.get("reason") ?? "").trim(),
        diagnosis: String(form.get("diagnosis") ?? "").trim()
      });
      if (result.memoryStatus === common.status.memoryUnavailable) {
        toast.warning(common.toasts.savedMemoryUnavailable);
      } else {
        toast.success(savedToast);
      }
      setEditingId(null);
      router.refresh();
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setPending(null);
    }
  }

  async function remove(visit: Visit) {
    setPending(visit.id);
    try {
      await api.deleteVisit(visit.id);
      toast.success(deletedToast);
      setConfirmDeleteId(null);
      router.refresh();
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setPending(null);
    }
  }

  return (
    <Card scroll="zoom-in">
      <div className="card-header">
        <h2 className="card-title">{copy.title}</h2>
        <p className="card-desc">{copy.description}</p>
      </div>
      <div className="card-body stack">
        {visits.length === 0 ? (
          <EmptyState>{copy.noVisits}</EmptyState>
        ) : (
          visits.map((visit) => {
            const busy = pending === visit.id;
            if (editingId === visit.id) {
              return (
                <form
                  key={visit.id}
                  className="card visit-entry"
                  onSubmit={(event) => save(event, visit)}
                >
                  <div className="card-body stack">
                    <div className="grid-2">
                      <div className="form-group">
                        <label className="label" htmlFor={`visit-hospital-${visit.id}`}>
                          {copy.hospitalLabel}
                        </label>
                        <input
                          className="input"
                          id={`visit-hospital-${visit.id}`}
                          name="hospitalName"
                          defaultValue={visit.hospitalName}
                          maxLength={120}
                          required
                          disabled={busy}
                        />
                      </div>
                      <div className="form-group">
                        <label className="label" htmlFor={`visit-doctor-${visit.id}`}>
                          {copy.doctorLabel}
                        </label>
                        <select
                          className="select"
                          id={`visit-doctor-${visit.id}`}
                          name="doctorId"
                          defaultValue={visit.doctorId}
                          disabled={busy}
                        >
                          {!doctors.some((doctor) => doctor.id === visit.doctorId) ? (
                            <option value={visit.doctorId}>{visit.doctorId}</option>
                          ) : null}
                          {doctors.map((doctor) => (
                            <option key={doctor.id} value={doctor.id}>
                              {doctor.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="label" htmlFor={`visit-date-${visit.id}`}>
                        {copy.dateLabel}
                      </label>
                      <input
                        className="input"
                        id={`visit-date-${visit.id}`}
                        name="date"
                        type="date"
                        defaultValue={visit.date}
                        required
                        disabled={busy}
                      />
                    </div>
                    <div className="form-group">
                      <label className="label" htmlFor={`visit-reason-${visit.id}`}>
                        {copy.reasonLabel}
                      </label>
                      <input
                        className="input"
                        id={`visit-reason-${visit.id}`}
                        name="reason"
                        defaultValue={visit.reason}
                        maxLength={200}
                        required
                        disabled={busy}
                      />
                    </div>
                    <div className="form-group">
                      <label className="label" htmlFor={`visit-diagnosis-${visit.id}`}>
                        {copy.diagnosisLabel}
                      </label>
                      <input
                        className="input"
                        id={`visit-diagnosis-${visit.id}`}
                        name="diagnosis"
                        defaultValue={visit.diagnosis}
                        maxLength={200}
                        required
                        disabled={busy}
                      />
                    </div>
                    <div className="inline-actions">
                      <button type="submit" className="btn btn-primary" disabled={busy}>
                        {busy ? copy.savingLabel : copy.saveLabel}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        disabled={busy}
                        onClick={() => setEditingId(null)}
                      >
                        {copy.cancelLabel}
                      </button>
                    </div>
                  </div>
                </form>
              );
            }
            return (
              <div className="card visit-entry" key={visit.id}>
                <div className="card-header">
                  <div className="card-header-row">
                    <strong>
                      {visit.date} · {visit.hospitalName || common.timeline.visitLabel}
                    </strong>
                    <Badge variant="primary">{doctorName(visit.doctorId)}</Badge>
                  </div>
                  <p className="card-desc">
                    {copy.reasonLabel}: <strong>{visit.reason}</strong> ·{" "}
                    {copy.diagnosisLabel}: <strong>{visit.diagnosis}</strong>
                  </p>
                </div>
                <div className="card-body" style={{ paddingTop: "0.25rem" }}>
                  {confirmDeleteId === visit.id ? (
                    <div className="inline-actions">
                      <span style={{ fontSize: "0.875rem", color: "var(--signal-danger)" }}>
                        {copy.deleteConfirm}
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        disabled={busy}
                        onClick={() => remove(visit)}
                      >
                        {copy.deleteConfirmLabel}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        {copy.cancelLabel}
                      </button>
                    </div>
                  ) : (
                    <div className="inline-actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        disabled={busy}
                        onClick={() => setEditingId(visit.id)}
                      >
                        {copy.editLabel}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(visit.id)}
                      >
                        {copy.deleteLabel}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
