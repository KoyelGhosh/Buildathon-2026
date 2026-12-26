"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "react-toastify";
import type {
  AppConfig,
  Patient,
  PatientRecordSet
} from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError, type ErrorCopy } from "@/lib/client/notify";
import { Card, EmptyState } from "@/components/ui/primitives";

export type ClinicalMode = "visits" | "medicines" | "allergies" | "tests";

type ClinicalCopy = AppConfig["pages"]["admin"]["clinical"];

function DeleteControls({
  confirming,
  busy,
  confirmText,
  copy,
  onAsk,
  onCancel,
  onConfirm
}: {
  confirming: boolean;
  busy: boolean;
  confirmText?: string;
  copy: ClinicalCopy;
  onAsk: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!confirming) {
    return (
      <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={onAsk}>
        {copy.deleteButton}
      </button>
    );
  }
  return (
    <span className="inline-actions">
      {confirmText ? (
        <span style={{ fontSize: "0.875rem", color: "var(--signal-danger)" }}>{confirmText}</span>
      ) : null}
      <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={onConfirm}>
        {copy.deleteConfirmButton}
      </button>
      <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={onCancel}>
        {copy.cancelButton}
      </button>
    </span>
  );
}

export function ClinicalPanel({
  mode,
  patients,
  copy,
  errors
}: {
  mode: ClinicalMode;
  patients: Patient[];
  copy: ClinicalCopy;
  errors: ErrorCopy;
}) {
  const [patientId, setPatientId] = useState(patients[0]?.id ?? "");
  const [data, setData] = useState<PatientRecordSet | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [allergyName, setAllergyName] = useState("");
  const [allergySeverity, setAllergySeverity] = useState("");
  const [allergyRecordedAt, setAllergyRecordedAt] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const load = useCallback(
    async (id: string) => {
      setLoading(true);
      try {
        setData(await api.getAdminClinical(id));
      } catch (error) {
        setData(null);
        notifyError(error, errors);
      } finally {
        setLoading(false);
      }
    },
    [errors]
  );

  useEffect(() => {
    setConfirmDeleteId(null);
    if (patientId) void load(patientId);
  }, [patientId, load]);

  async function run(key: string, action: () => Promise<void>, doneToast?: string) {
    setBusyKey(key);
    try {
      await action();
      toast.success(doneToast ?? copy.savedToast);
      setConfirmDeleteId(null);
      await load(patientId);
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setBusyKey(null);
    }
  }

  const section = copy[mode];
  const busy = (key: string) => busyKey === key;

  let body: ReactNode = null;
  if (patients.length === 0) {
    body = (
      <EmptyState>
        <strong>{copy.noConsentedTitle}</strong>
        <div>{copy.noConsentedBody}</div>
      </EmptyState>
    );
  } else if (loading || !data) {
    body = <EmptyState>{copy.consentNote}</EmptyState>;
  } else if (mode === "visits") {
    body = data.visits.length === 0 ? (
      <EmptyState>
        <strong>{section.emptyTitle}</strong>
        <div>{section.emptyBody}</div>
      </EmptyState>
    ) : (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {section.headers.map((header: string) => (
                <th key={header}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.visits.map((visit) => (
              <tr key={visit.id}>
                <td>{visit.date}</td>
                <td>{visit.hospitalName || "—"}</td>
                <td>{visit.reason}</td>
                <td>{visit.diagnosis}</td>
                <td>
                  <code>{visit.doctorId}</code>
                </td>
                <td>
                  <DeleteControls
                    confirming={confirmDeleteId === visit.id}
                    busy={busy(visit.id)}
                    confirmText={section.deleteConfirm}
                    copy={copy}
                    onAsk={() => setConfirmDeleteId(visit.id)}
                    onCancel={() => setConfirmDeleteId(null)}
                    onConfirm={() =>
                      run(visit.id, async () => {
                        await api.deleteAdminVisit(visit.id);
                      }, copy.deletedToast)
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  } else if (mode === "medicines") {
    body = data.medicines.length === 0 ? (
      <EmptyState>
        <strong>{section.emptyTitle}</strong>
        <div>{section.emptyBody}</div>
      </EmptyState>
    ) : (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {section.headers.map((header: string) => (
                <th key={header}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.medicines.map((medicine) => (
              <tr key={medicine.id}>
                <td>
                  <form
                    className="inline-actions"
                    onSubmit={(event: FormEvent<HTMLFormElement>) => {
                      event.preventDefault();
                      const form = new FormData(event.currentTarget);
                      void run(medicine.id, async () => {
                        await api.updateAdminMedicine(medicine.id, {
                          dose: String(form.get("dose") ?? ""),
                          status: String(form.get("status") ?? "active") as "active" | "stopped"
                        });
                      });
                    }}
                  >
                    <strong>{medicine.name}</strong>
                    <input
                      className="input"
                      name="dose"
                      defaultValue={medicine.dose}
                      disabled={busy(medicine.id)}
                      aria-label="Dose"
                    />
                    <select
                      className="input"
                      name="status"
                      defaultValue={medicine.status}
                      disabled={busy(medicine.id)}
                      aria-label="Status"
                    >
                      <option value="active">{copy.medicines.activeLabel}</option>
                      <option value="stopped">{copy.medicines.stoppedLabel}</option>
                    </select>
                    <span style={{ fontSize: "0.875rem", color: "var(--ink-secondary)" }}>
                      {medicine.prescribedAt}
                    </span>
                    <button type="submit" className="btn btn-sm btn-outline" disabled={busy(medicine.id)}>
                      {busy(medicine.id) ? copy.savingButton : copy.saveButton}
                    </button>
                  </form>
                </td>
                <td>
                  <DeleteControls
                    confirming={confirmDeleteId === medicine.id}
                    busy={busy(medicine.id)}
                    confirmText={section.deleteConfirm}
                    copy={copy}
                    onAsk={() => setConfirmDeleteId(medicine.id)}
                    onCancel={() => setConfirmDeleteId(null)}
                    onConfirm={() =>
                      run(medicine.id, async () => {
                        await api.deleteAdminMedicine(medicine.id);
                      }, copy.deletedToast)
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  } else if (mode === "allergies") {
    body = (
      <>
        <div className="card-body">
          <form
            className="visit-form-grid"
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              void run("add-allergy", async () => {
                await api.addAdminAllergy(patientId, {
                  name: allergyName.trim(),
                  severity: allergySeverity.trim() || undefined,
                  recordedAt: allergyRecordedAt
                });
                setAllergyName("");
                setAllergySeverity("");
              });
            }}
          >
            <div className="form-group">
              <label className="label" htmlFor="allergy-name">{copy.allergies.nameLabel}</label>
              <input className="input" id="allergy-name" value={allergyName} required onChange={(e) => setAllergyName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="allergy-severity">{copy.allergies.severityLabel}</label>
              <input className="input" id="allergy-severity" value={allergySeverity} onChange={(e) => setAllergySeverity(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="allergy-recorded">{copy.allergies.recordedAtLabel}</label>
              <input className="input" id="allergy-recorded" type="date" value={allergyRecordedAt} required onChange={(e) => setAllergyRecordedAt(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy("add-allergy")}>
              {busy("add-allergy") ? copy.allergies.addingButton : copy.allergies.addButton}
            </button>
          </form>
        </div>
        {data.allergies.length === 0 ? (
          <EmptyState>
            <strong>{section.emptyTitle}</strong>
            <div>{section.emptyBody}</div>
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {section.headers.map((header: string) => (
                    <th key={header}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.allergies.map((allergy) => (
                  <tr key={allergy.id}>
                    <td>{allergy.name}</td>
                    <td>{allergy.severity}</td>
                    <td>{allergy.recordedAt}</td>
                    <td>
                      <DeleteControls
                        confirming={confirmDeleteId === allergy.id}
                        busy={busy(allergy.id)}
                        confirmText={section.deleteConfirm}
                        copy={copy}
                        onAsk={() => setConfirmDeleteId(allergy.id)}
                        onCancel={() => setConfirmDeleteId(null)}
                        onConfirm={() =>
                          run(allergy.id, async () => {
                            await api.deleteAdminAllergy(allergy.id);
                          }, copy.deletedToast)
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  } else {
    body = (
      <>
        {data.visits.length === 0 ? (
          <EmptyState>{copy.tests.noVisits}</EmptyState>
        ) : (
          <div className="card-body">
            <form
              key={patientId}
              className="visit-form-grid"
              onSubmit={(event: FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                void run("add-test", async () => {
                  await api.addAdminTest(patientId, {
                    visitId: String(form.get("visitId") ?? ""),
                    name: String(form.get("name") ?? ""),
                    date: String(form.get("date") ?? ""),
                    result: String(form.get("result") ?? "") || undefined,
                    status: String(form.get("status") ?? "ordered") as "ordered" | "completed"
                  });
                });
              }}
            >
              <div className="form-group">
                <label className="label" htmlFor="test-visit">{copy.tests.visitLabel}</label>
                <select className="input" id="test-visit" name="visitId" defaultValue={data.visits[0]?.id}>
                  {data.visits.map((visit) => (
                    <option key={visit.id} value={visit.id}>
                      {visit.date} — {visit.reason}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label" htmlFor="test-name">{copy.tests.nameLabel}</label>
                <input className="input" id="test-name" name="name" required />
              </div>
              <div className="form-group">
                <label className="label" htmlFor="test-date">{copy.tests.dateLabel}</label>
                <input className="input" id="test-date" name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
              </div>
              <div className="form-group">
                <label className="label" htmlFor="test-result">{copy.tests.resultLabel}</label>
                <input className="input" id="test-result" name="result" />
              </div>
              <div className="form-group">
                <label className="label" htmlFor="test-status">{copy.tests.statusLabel}</label>
                <select className="input" id="test-status" name="status" defaultValue="ordered">
                  <option value="ordered">{copy.tests.orderedLabel}</option>
                  <option value="completed">{copy.tests.completedLabel}</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary" disabled={busy("add-test")}>
                {busy("add-test") ? copy.tests.addingButton : copy.tests.addButton}
              </button>
            </form>
          </div>
        )}
        {data.tests.length === 0 ? (
          <EmptyState>
            <strong>{section.emptyTitle}</strong>
            <div>{section.emptyBody}</div>
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {section.headers.map((header: string) => (
                    <th key={header}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.tests.map((test) => (
                  <tr key={test.id}>
                    <td>
                      <form
                        className="inline-actions"
                        onSubmit={(event: FormEvent<HTMLFormElement>) => {
                          event.preventDefault();
                          const form = new FormData(event.currentTarget);
                          void run(test.id, async () => {
                            await api.updateAdminTest(test.id, {
                              result: String(form.get("result") ?? ""),
                              status: String(form.get("status") ?? "ordered") as "ordered" | "completed"
                            });
                          });
                        }}
                      >
                        <strong>{test.name}</strong>
                        <span style={{ fontSize: "0.875rem", color: "var(--ink-secondary)" }}>{test.date}</span>
                        <input className="input" name="result" defaultValue={test.result} disabled={busy(test.id)} aria-label={copy.tests.resultLabel} />
                        <select className="input" name="status" defaultValue={test.status} disabled={busy(test.id)} aria-label={copy.tests.statusLabel}>
                          <option value="ordered">{copy.tests.orderedLabel}</option>
                          <option value="completed">{copy.tests.completedLabel}</option>
                        </select>
                        <button type="submit" className="btn btn-sm btn-outline" disabled={busy(test.id)}>
                          {busy(test.id) ? copy.savingButton : copy.saveButton}
                        </button>
                      </form>
                    </td>
                    <td>
                      <DeleteControls
                        confirming={confirmDeleteId === test.id}
                        busy={busy(test.id)}
                        confirmText={section.deleteConfirm}
                        copy={copy}
                        onAsk={() => setConfirmDeleteId(test.id)}
                        onCancel={() => setConfirmDeleteId(null)}
                        onConfirm={() =>
                          run(test.id, async () => {
                            await api.deleteAdminTest(test.id);
                          }, copy.deletedToast)
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  }

  return (
    <Card scroll="zoom-in">
      <div className="card-header">
        <div>
          <h2 className="card-title">{section.title}</h2>
          <p className="card-desc">{copy.consentNote}</p>
        </div>
        {patients.length > 0 ? (
          <div className="form-group">
            <label className="label" htmlFor="clinical-patient">{copy.patientLabel}</label>
            <select
              className="input"
              id="clinical-patient"
              value={patientId}
              onChange={(event) => setPatientId(event.target.value)}
            >
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.name} ({patient.id})
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
      {body}
    </Card>
  );
}
