"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { Alert, AppConfig, MedicineStatus } from "@/lib/config/types";
import { ApiError, api, type CheckPayload, type CreateVisitPayload } from "@/lib/api-client";
import { startDictation, type DictationLang } from "@/lib/client/dictation";
import { notifyError } from "@/lib/client/notify";
import { showTechNotes } from "@/lib/env";
import {
  AlertBox,
  Badge,
  Card,
  Field,
  Terminal
} from "@/components/ui/primitives";

type NewVisitCopy = AppConfig["pages"]["newVisit"];
type CommonCopy = AppConfig["common"];

type FormState = {
  doctorId: string;
  hospitalName: string;
  date: string;
  reason: string;
  diagnosis: string;
  medicineName: string;
  medicineDose: string;
  medicineStatus: MedicineStatus;
  allergy: string;
  test: string;
};

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function VisitForm({
  doctors,
  copy,
  common,
  features
}: {
  doctors: { id: string; name: string; department?: string }[];
  copy: NewVisitCopy;
  common: CommonCopy;
  features: AppConfig["features"];
}) {
  const router = useRouter();
  const emptyForm = (doctorId = doctors[0]?.id ?? ""): FormState => ({
    doctorId,
    hospitalName: "",
    date: today(),
    reason: "",
    diagnosis: "",
    medicineName: "",
    medicineDose: "",
    medicineStatus: "active",
    allergy: "",
    test: ""
  });
  const [form, setForm] = useState<FormState>(() => emptyForm());
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [factPreview, setFactPreview] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [dictLang, setDictLang] = useState<DictationLang>("en-IN");

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function checkPayload(): CheckPayload {
    return {
      date: form.date,
      hospitalName: form.hospitalName.trim() || undefined,
      medicine: form.medicineName.trim()
        ? {
            name: form.medicineName.trim(),
            dose: form.medicineDose.trim(),
            status: form.medicineStatus
          }
        : null,
      allergy: form.allergy,
      test: form.test
    };
  }

  function submitPayload(): CreateVisitPayload {
    return {
      doctorId: form.doctorId,
      hospitalName: form.hospitalName.trim(),
      date: form.date,
      reason: form.reason.trim(),
      diagnosis: form.diagnosis.trim(),
      medicine: form.medicineName.trim()
        ? {
            name: form.medicineName.trim(),
            dose: form.medicineDose.trim(),
            status: form.medicineStatus
          }
        : null,
      allergies: form.allergy
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      test: form.test.trim() ? { name: form.test.trim() } : null
    };
  }

  useEffect(() => {
    const hasData =
      form.reason.trim() ||
      form.diagnosis.trim() ||
      form.medicineName.trim() ||
      form.test.trim() ||
      form.allergy.trim();
    if (!hasData) {
      setAlerts([]);
      setFactPreview([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const result = await api.check(checkPayload(), { silent: true });
        if (!cancelled) {
          setAlerts(result.alerts);
          setFactPreview(result.factPreview);
        }
      } catch {
        // Live checks are advisory; submit still reports errors.
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    form.doctorId,
    form.hospitalName,
    form.date,
    form.reason,
    form.diagnosis,
    form.medicineName,
    form.medicineDose,
    form.medicineStatus,
    form.allergy,
    form.test
  ]);

  if (doctors.length === 0) {
    return (
      <Card scroll="zoom-in">
        <div className="card-body stack">
          <strong>{copy.noDoctorsTitle}</strong>
          <p className="card-desc">{copy.noDoctorsBody}</p>
        </div>
      </Card>
    );
  }

  async function runCheck(notify: boolean) {
    try {
      const result = await api.check(checkPayload());
      setAlerts(result.alerts);
      setFactPreview(result.factPreview);
      if (notify) {
        if (result.alerts.length) toast.warning(copy.alertsTitle);
        else toast.success(copy.noAlerts);
      }
    } catch (error) {
      if (notify) notifyError(error, common.errors);
    }
  }

  async function submit() {
    const errors: Record<string, string> = {};
    if (!form.hospitalName.trim()) errors.hospitalName = copy.validation.hospitalName;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) errors.date = copy.validation.date;
    if (!form.doctorId) errors.doctorId = copy.validation.doctor;
    if (!form.reason.trim()) errors.reason = copy.validation.reason;
    if (!form.diagnosis.trim()) errors.diagnosis = copy.validation.diagnosis;
    if (form.medicineName.trim() && !form.medicineDose.trim()) {
      errors.medicineDose = copy.validation.medicineDose;
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      toast.error(Object.values(errors)[0]);
      return;
    }

    setSaving(true);
    try {
      const result = await api.createVisit(submitPayload());
      if (result.memoryStatus === common.status.memoryUnavailable) {
        toast.warning(common.toasts.savedMemoryUnavailable);
      } else {
        toast.success(common.toasts.visitSavedPlain);
      }
      setForm(emptyForm(form.doctorId));
      setAlerts([]);
      setFactPreview([]);
      setFieldErrors({});
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.fields) setFieldErrors(error.fields);
      notifyError(error, common.errors);
    } finally {
      setSaving(false);
    }
  }

  function dictate(field: "reason" | "diagnosis") {
    if (!features.voiceDictation) {
      toast.info(common.voice.unsupported);
      return;
    }
    const status = startDictation(dictLang, (text) => update(field, text));
    if (status === "unsupported") {
      toast.info(common.voice.unsupported);
      return;
    }
    toast.info(dictLang === "en-IN" ? common.voice.promptEn : common.voice.promptBn);
  }

  function loadPreset(values: NewVisitCopy["presets"][number]["values"]) {
    setForm({
      doctorId: form.doctorId,
      hospitalName: values.hospitalName,
      date: values.date,
      reason: values.reason,
      diagnosis: values.diagnosis,
      medicineName: values.medicineName,
      medicineDose: values.medicineDose,
      medicineStatus: values.medicineStatus as MedicineStatus,
      allergy: values.allergy,
      test: values.test
    });
    setFieldErrors({});
  }

  return (
    <div className="grid-sidebar" data-scroll="zoom-in">
      <Card>
        <div className="card-header">
          <div className="card-header-row">
            <h2 className="card-title">{copy.formTitle}</h2>
            <Badge variant="primary">{copy.badge}</Badge>
          </div>
          {showTechNotes ? <p className="card-desc">{copy.memoryNote}</p> : null}
        </div>
        <div className="card-body">
          {features.demoPresets && copy.presets.length ? (
            <div className="stack-sm">
              <span className="label">{copy.presetsTitle}</span>
              <div className="inline-actions">
                {copy.presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => loadPreset(preset.values)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="inline-actions" style={{ justifyContent: "space-between" }}>
            <span className="label">{common.voice.langLabel}</span>
            <div className="inline-actions" role="group" aria-label={common.voice.langLabel}>
              {(["en-IN", "bn-IN"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className={`btn btn-sm ${dictLang === lang ? "btn-primary" : "btn-outline"}`}
                  aria-pressed={dictLang === lang}
                  onClick={() => setDictLang(lang)}
                >
                  {lang === "en-IN" ? common.voice.enLabel : common.voice.bnLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-2">
            <Field
              label={copy.fields.hospitalName.label}
              required
              error={fieldErrors.hospitalName}
            >
              <input
                className="input"
                value={form.hospitalName}
                placeholder={copy.fields.hospitalName.placeholder}
                maxLength={120}
                onChange={(event) => update("hospitalName", event.target.value)}
              />
            </Field>
            <Field label={copy.doctorLabel} required error={fieldErrors.doctorId}>
              <select
                className="select"
                value={form.doctorId}
                aria-label={copy.doctorLabel}
                onChange={(event) => update("doctorId", event.target.value)}
              >
                <option value="">{copy.doctorPlaceholder}</option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.department ? `${doctor.name} · ${doctor.department}` : doctor.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid-2">
            <Field label={copy.fields.date.label} required error={fieldErrors.date}>
              <input
                className="input"
                type="date"
                value={form.date}
                aria-label={copy.fields.date.aria}
                onChange={(event) => update("date", event.target.value)}
              />
            </Field>
            <Field
              label={copy.fields.reason.label}
              required
              error={fieldErrors.reason}
              action={
                <button
                  type="button"
                  className="btn btn-secondary dictate-btn"
                  onClick={() => dictate("reason")}
                >
                  {common.voice.dictateLabel}
                </button>
              }
            >
              <textarea
                className="input"
                rows={2}
                value={form.reason}
                placeholder={copy.fields.reason.placeholder}
                onChange={(event) => update("reason", event.target.value)}
              />
            </Field>
          </div>

          <Field
            label={copy.fields.diagnosis.label}
            required
            error={fieldErrors.diagnosis}
            action={
              <button
                type="button"
                className="btn btn-secondary dictate-btn"
                onClick={() => dictate("diagnosis")}
              >
                {common.voice.dictateLabel}
              </button>
            }
          >
            <textarea
              className="input"
              rows={2}
              value={form.diagnosis}
              placeholder={copy.fields.diagnosis.placeholder}
              onChange={(event) => update("diagnosis", event.target.value)}
            />
          </Field>

          <div className="grid-3">
            <Field label={copy.fields.medicineName.label}>
              <input
                className="input"
                value={form.medicineName}
                placeholder={copy.fields.medicineName.placeholder}
                onChange={(event) => update("medicineName", event.target.value)}
              />
            </Field>
            <Field label={copy.fields.medicineDose.label} error={fieldErrors.medicineDose}>
              <input
                className="input"
                value={form.medicineDose}
                placeholder={copy.fields.medicineDose.placeholder}
                onChange={(event) => update("medicineDose", event.target.value)}
              />
            </Field>
            <Field label={copy.fields.medicineStatus.label}>
              <select
                className="select"
                value={form.medicineStatus}
                onChange={(event) =>
                  update("medicineStatus", event.target.value as MedicineStatus)
                }
              >
                {copy.fields.medicineStatus.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid-2">
            <Field label={copy.fields.allergy.label}>
              <input
                className="input"
                value={form.allergy}
                placeholder={copy.fields.allergy.placeholder}
                onChange={(event) => update("allergy", event.target.value)}
              />
            </Field>
            <Field label={copy.fields.test.label}>
              <input
                className="input"
                value={form.test}
                placeholder={copy.fields.test.placeholder}
                onChange={(event) => update("test", event.target.value)}
              />
            </Field>
          </div>

          <div id="liveAlertsBox" className="stack" style={{ gap: "0.55rem" }}>
            {alerts.map((alert) => (
              <AlertBox
                key={`${alert.type}-${alert.message}`}
                variant={alert.severity}
                title={alert.title}
              >
                {alert.message}
              </AlertBox>
            ))}
          </div>
        </div>

        <div className="card-footer">
          <button type="button" className="btn btn-outline" onClick={() => runCheck(true)}>
            {copy.checkLabel}
          </button>
          <button type="button" className="btn btn-primary" onClick={submit} disabled={saving}>
            {copy.saveLabel}
          </button>
        </div>
      </Card>

      <div className="stack">
        <Card hover>
          <div className="card-header">
            <h3 className="card-title">{copy.factPreviewTitle}</h3>
            {showTechNotes ? <p className="card-desc">{copy.factPreviewDescription}</p> : null}
          </div>
          <div className="card-body">
            <Terminal>
              {factPreview.length
                ? factPreview.map((line) => <div key={line}>{line}</div>)
                : copy.factEmpty}
            </Terminal>
            {showTechNotes ? (
              <AlertBox variant="neutral">{copy.memoryNote}</AlertBox>
            ) : null}
          </div>
        </Card>

        {features.photoExtraction ? (
          <Card hover>
            <div className="card-header">
              <h3 className="card-title">{copy.photoTitle}</h3>
              <p className="card-desc">{copy.photoDescription}</p>
            </div>
            <div className="card-body">
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => toast.info(copy.photoToast)}
              >
                {copy.photoButton}
              </button>
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
