"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Patient } from "@/lib/config/types";
import { ApiError, api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";
import { Card, Field } from "@/components/ui/primitives";

export function PatientProfileForm({
  patient,
  copy,
  errors
}: {
  patient: Patient;
  copy: AppConfig["pages"]["patientPortal"]["profile"];
  errors: AppConfig["common"]["errors"];
}) {
  const router = useRouter();
  const [name, setName] = useState(patient.name);
  const [age, setAge] = useState(patient.age === null ? "" : String(patient.age));
  const [sex, setSex] = useState(patient.sex ?? "");
  const [summary, setSummary] = useState(patient.summary);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = copy.nameLabel;
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setPending(true);
    try {
      await api.updatePatientProfile({
        name: name.trim(),
        ...(age.trim() ? { age: Number(age) } : {}),
        ...(sex.trim() ? { sex: sex.trim() } : {}),
        summary: summary.trim()
      });
      toast.success(copy.savedToast);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.fields) setFieldErrors(error.fields);
      notifyError(error, errors);
    } finally {
      setPending(false);
    }
  }

  return (
    <Card scroll="zoom-in">
      <div className="card-header">
        <h2 className="card-title">{copy.formTitle}</h2>
      </div>
      <form className="card-body" onSubmit={submit}>
        <div className="grid-2">
          <Field label={copy.nameLabel} required error={fieldErrors.name}>
            <input
              className="input"
              value={name}
              maxLength={120}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          <Field label={copy.emailLabel}>
            <input className="input" value={patient.email ?? ""} readOnly disabled />
            <span className="card-desc">{copy.emailReadOnly}</span>
          </Field>
        </div>
        <div className="grid-2">
          <Field label={copy.ageLabel} error={fieldErrors.age}>
            <input
              className="input"
              type="number"
              min={0}
              max={150}
              placeholder={copy.agePlaceholder}
              value={age}
              onChange={(event) => setAge(event.target.value)}
            />
          </Field>
          <Field label={copy.sexLabel} error={fieldErrors.sex}>
            <input
              className="input"
              placeholder={copy.sexPlaceholder}
              value={sex}
              maxLength={40}
              onChange={(event) => setSex(event.target.value)}
            />
          </Field>
        </div>
        <Field label={copy.summaryLabel} error={fieldErrors.summary}>
          <textarea
            className="input"
            rows={3}
            maxLength={500}
            value={summary}
            onChange={(event) => setSummary(event.target.value)}
          />
        </Field>
        <div className="inline-actions">
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? copy.savingButton : copy.saveButton}
          </button>
          <Link href="/patient/summary" className="btn btn-outline">
            {copy.summaryLinkLabel}
          </Link>
          <Link href="/patient/requests" className="btn btn-outline">
            {copy.requestsLinkLabel}
          </Link>
          <Link href="/patient/hospitals" className="btn btn-outline">
            {copy.hospitalsLinkLabel}
          </Link>
        </div>
      </form>
    </Card>
  );
}
