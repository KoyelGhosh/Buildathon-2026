"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Patient } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError, type ErrorCopy } from "@/lib/client/notify";
import { Card, EmptyState } from "@/components/ui/primitives";

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

export function PatientsTab({
  patients,
  copy,
  errors
}: {
  patients: Patient[];
  copy: AppConfig["pages"]["admin"]["patients"];
  errors: ErrorCopy;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [sex, setSex] = useState("");
  const [summary, setSummary] = useState("");
  const [createdAt, setCreatedAt] = useState(new Date().toISOString().slice(0, 10));
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    try {
      const patient = await api.createPatient({
        name: name.trim(),
        age: Number(age),
        sex: sex.trim(),
        summary: summary.trim(),
        createdAt: createdAt || undefined
      });
      toast.success(fill(copy.createdToast, { name: patient.name }));
      setName("");
      setAge("");
      setSex("");
      setSummary("");
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setCreating(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>, patient: Patient) {
    event.preventDefault();
    setBusyId(patient.id);
    const form = new FormData(event.currentTarget);
    try {
      const updated = await api.updatePatient(patient.id, {
        name: String(form.get("name") ?? ""),
        age: Number(form.get("age")),
        sex: String(form.get("sex") ?? ""),
        summary: String(form.get("summary") ?? "")
      });
      toast.success(fill(copy.savedToast, { name: updated.name }));
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(patient: Patient) {
    setBusyId(patient.id);
    try {
      await api.deletePatient(patient.id);
      toast.success(fill(copy.deletedToast, { name: patient.name }));
      setConfirmDeleteId(null);
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <Card scroll="zoom-in">
        <div className="card-header">
          <h2 className="card-title">{copy.createTitle}</h2>
        </div>
        <div className="card-body">
        <form onSubmit={create} className="visit-form-grid">
          <div className="form-group">
            <label className="label" htmlFor="new-patient-name">{copy.nameLabel}</label>
            <input className="input" id="new-patient-name" value={name} required onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="new-patient-age">{copy.ageLabel}</label>
            <input className="input" id="new-patient-age" type="number" min={0} max={150} value={age} required onChange={(e) => setAge(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="new-patient-sex">{copy.sexLabel}</label>
            <input className="input" id="new-patient-sex" value={sex} required onChange={(e) => setSex(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="new-patient-created">{copy.createdAtLabel}</label>
            <input className="input" id="new-patient-created" type="date" value={createdAt} onChange={(e) => setCreatedAt(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="new-patient-summary">{copy.summaryLabel}</label>
            <textarea className="input" id="new-patient-summary" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={creating}>
            {creating ? copy.creatingButton : copy.createButton}
          </button>
        </form>
        </div>
      </Card>

      <Card scroll="zoom-in" className="section-gap">
        <div className="card-header">
          <h2 className="card-title">{copy.title}</h2>
          <p className="card-desc">{copy.description}</p>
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
              {patients.length === 0 ? (
                <tr>
                  <td colSpan={copy.headers.length}>
                    <EmptyState>{copy.description}</EmptyState>
                  </td>
                </tr>
              ) : (
                patients.map((patient) => {
                  const busy = busyId === patient.id;
                  const confirming = confirmDeleteId === patient.id;
                  return (
                    <tr key={patient.id}>
                      <td>
                        <code>{patient.id}</code>
                      </td>
                      <td colSpan={6}>
                        <form className="inline-actions" onSubmit={(event) => save(event, patient)}>
                          <input className="input" name="name" defaultValue={patient.name} aria-label={copy.nameLabel} disabled={busy} />
                          <input className="input" name="age" type="number" min={0} max={150} defaultValue={patient.age ?? ""} aria-label={copy.ageLabel} disabled={busy} style={{ width: "5rem" }} />
                          <input className="input" name="sex" defaultValue={patient.sex ?? ""} aria-label={copy.sexLabel} disabled={busy} style={{ width: "7rem" }} />
                          <textarea className="input" name="summary" rows={2} defaultValue={patient.summary} aria-label={copy.summaryLabel} disabled={busy} />
                          <span style={{ fontSize: "0.875rem", color: "var(--ink-secondary)" }}>{patient.createdAt}</span>
                          <button type="submit" className="btn btn-sm btn-outline" disabled={busy}>
                            {busy && !confirming ? copy.savingButton : copy.saveButton}
                          </button>
                          {confirming ? (
                            <>
                              <span style={{ fontSize: "0.875rem", color: "var(--signal-danger)" }}>{copy.deleteWarning}</span>
                              <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={() => remove(patient)}>
                                {copy.deleteConfirmButton}
                              </button>
                              <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => setConfirmDeleteId(null)}>
                                {copy.cancelButton}
                              </button>
                            </>
                          ) : (
                            <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => setConfirmDeleteId(patient.id)}>
                              {copy.deleteButton}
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
