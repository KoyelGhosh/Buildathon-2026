"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { Allergy, AppConfig } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";
import { AlertBox, Card, EmptyState } from "@/components/ui/primitives";

type AllergiesCopy = AppConfig["pages"]["patientPortal"]["clinical"]["allergies"];

export function PatientAllergiesCard({
  allergies,
  copy,
  common,
  savedToast,
  deletedToast
}: {
  allergies: Allergy[];
  copy: AllergiesCopy;
  common: AppConfig["common"];
  savedToast: string;
  deletedToast: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [severity, setSeverity] = useState("");
  const [recordedAt, setRecordedAt] = useState(new Date().toISOString().slice(0, 10));
  const [adding, setAdding] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAdding(true);
    try {
      await api.addAllergy({
        name: name.trim(),
        severity: severity.trim() || undefined,
        recordedAt
      });
      toast.success(savedToast);
      setName("");
      setSeverity("");
      router.refresh();
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setAdding(false);
    }
  }

  async function remove(allergy: Allergy) {
    setPending(allergy.id);
    try {
      await api.deleteAllergy(allergy.id);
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
        <form className="visit-form-grid" onSubmit={add}>
          <div className="form-group">
            <label className="label" htmlFor="own-allergy-name">
              {copy.nameLabel}
            </label>
            <input
              className="input"
              id="own-allergy-name"
              value={name}
              maxLength={120}
              required
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="own-allergy-severity">
              {copy.severityLabel}
            </label>
            <input
              className="input"
              id="own-allergy-severity"
              value={severity}
              maxLength={80}
              onChange={(event) => setSeverity(event.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="own-allergy-recorded">
              {copy.recordedAtLabel}
            </label>
            <input
              className="input"
              id="own-allergy-recorded"
              type="date"
              value={recordedAt}
              required
              onChange={(event) => setRecordedAt(event.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={adding}>
            {adding ? copy.addingButton : copy.addButton}
          </button>
        </form>

        {allergies.length === 0 ? (
          <EmptyState>
            <strong>{copy.emptyTitle}</strong>
            <div>{copy.emptyBody}</div>
          </EmptyState>
        ) : (
          allergies.map((allergy) => (
            <AlertBox key={allergy.id} variant="danger">
              <div className="card-header-row">
                <strong>
                  {allergy.severity ? `${allergy.name} (${allergy.severity})` : allergy.name}
                </strong>
                <span style={{ fontSize: "0.8125rem" }}>{allergy.recordedAt}</span>
              </div>
              {confirmDeleteId === allergy.id ? (
                <div className="inline-actions" style={{ marginTop: "0.5rem" }}>
                  <span style={{ fontSize: "0.875rem" }}>{copy.deleteConfirm}</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    disabled={pending === allergy.id}
                    onClick={() => remove(allergy)}
                  >
                    {copy.deleteConfirmLabel}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    disabled={pending === allergy.id}
                    onClick={() => setConfirmDeleteId(null)}
                  >
                    {copy.cancelLabel}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  style={{ marginTop: "0.5rem" }}
                  disabled={pending === allergy.id}
                  onClick={() => setConfirmDeleteId(allergy.id)}
                >
                  {copy.deleteLabel}
                </button>
              )}
            </AlertBox>
          ))
        )}
      </div>
    </Card>
  );
}
