"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, DiagnosticTest, Visit } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";
import { Card, EmptyState } from "@/components/ui/primitives";

type TestsCopy = AppConfig["pages"]["patientPortal"]["clinical"]["tests"];

export function PatientTestsCard({
  tests,
  visits,
  copy,
  common,
  savedToast,
  deletedToast
}: {
  tests: DiagnosticTest[];
  visits: Visit[];
  copy: TestsCopy;
  common: AppConfig["common"];
  savedToast: string;
  deletedToast: string;
}) {
  const router = useRouter();
  const [visitId, setVisitId] = useState(visits[0]?.id ?? "");
  const [name, setName] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [result, setResult] = useState("");
  const [status, setStatus] = useState<"ordered" | "completed">("ordered");
  const [adding, setAdding] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAdding(true);
    try {
      await api.addTest({
        visitId,
        name: name.trim(),
        date,
        result: result.trim() || undefined,
        status
      });
      toast.success(savedToast);
      setName("");
      setResult("");
      setStatus("ordered");
      router.refresh();
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setAdding(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>, test: DiagnosticTest) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(test.id);
    try {
      await api.updateTest(test.id, {
        name: String(form.get("name") ?? "").trim(),
        date: String(form.get("date") ?? ""),
        result: String(form.get("result") ?? "").trim(),
        status: String(form.get("status") ?? "ordered") as "ordered" | "completed"
      });
      toast.success(savedToast);
      router.refresh();
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setPending(null);
    }
  }

  async function remove(test: DiagnosticTest) {
    setPending(test.id);
    try {
      await api.deleteTest(test.id);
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
    <Card hover>
      <div className="card-header">
        <h2 className="card-title">{copy.title}</h2>
        <p className="card-desc">{copy.description}</p>
      </div>
      <div className="card-body stack">
        {visits.length === 0 ? (
          <EmptyState>{copy.noVisits}</EmptyState>
        ) : (
          <form className="visit-form-grid" onSubmit={add}>
            <div className="form-group">
              <label className="label" htmlFor="own-test-visit">
                {copy.visitLabel}
              </label>
              <select
                className="select"
                id="own-test-visit"
                value={visitId}
                onChange={(event) => setVisitId(event.target.value)}
              >
                {visits.map((visit) => (
                  <option key={visit.id} value={visit.id}>
                    {visit.date} — {visit.reason}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="label" htmlFor="own-test-name">
                {copy.nameLabel}
              </label>
              <input
                className="input"
                id="own-test-name"
                value={name}
                maxLength={120}
                required
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="own-test-date">
                {copy.dateLabel}
              </label>
              <input
                className="input"
                id="own-test-date"
                type="date"
                value={date}
                required
                onChange={(event) => setDate(event.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="own-test-result">
                {copy.resultLabel}
              </label>
              <input
                className="input"
                id="own-test-result"
                value={result}
                maxLength={200}
                onChange={(event) => setResult(event.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="own-test-status">
                {copy.statusLabel}
              </label>
              <select
                className="select"
                id="own-test-status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as "ordered" | "completed")
                }
              >
                <option value="ordered">{copy.orderedLabel}</option>
                <option value="completed">{copy.completedLabel}</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary" disabled={adding}>
              {adding ? copy.addingButton : copy.addButton}
            </button>
          </form>
        )}

        {tests.length === 0 ? (
          <EmptyState>
            <strong>{copy.emptyTitle}</strong>
            <div>{copy.emptyBody}</div>
          </EmptyState>
        ) : (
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
                {tests.map((test) => {
                  const busy = pending === test.id;
                  return (
                    <tr key={test.id}>
                      <td>
                        <form
                          className="inline-actions"
                          onSubmit={(event) => save(event, test)}
                        >
                          <input
                            className="input"
                            name="name"
                            defaultValue={test.name}
                            aria-label={copy.nameLabel}
                            disabled={busy}
                          />
                          <input
                            className="input"
                            name="date"
                            type="date"
                            defaultValue={test.date}
                            aria-label={copy.dateLabel}
                            disabled={busy}
                          />
                          <input
                            className="input"
                            name="result"
                            defaultValue={test.result}
                            aria-label={copy.resultLabel}
                            disabled={busy}
                          />
                          <select
                            className="input"
                            name="status"
                            defaultValue={test.status === "completed" ? "completed" : "ordered"}
                            aria-label={copy.statusLabel}
                            disabled={busy}
                          >
                            <option value="ordered">{copy.orderedLabel}</option>
                            <option value="completed">{copy.completedLabel}</option>
                          </select>
                          <button type="submit" className="btn btn-sm btn-outline" disabled={busy}>
                            {busy ? copy.savingLabel : copy.saveLabel}
                          </button>
                        </form>
                      </td>
                      <td>
                        {confirmDeleteId === test.id ? (
                          <div className="inline-actions">
                            <span style={{ fontSize: "0.875rem", color: "var(--signal-danger)" }}>
                              {copy.deleteConfirm}
                            </span>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              disabled={busy}
                              onClick={() => remove(test)}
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
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            disabled={busy}
                            onClick={() => setConfirmDeleteId(test.id)}
                          >
                            {copy.deleteLabel}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  );
}
