"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Doctor, Hospital } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError, type ErrorCopy } from "@/lib/client/notify";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

export function DoctorsTab({
  doctors,
  hospitals,
  copy,
  errors,
  hospitalScoped = false
}: {
  doctors: Doctor[];
  hospitals: Hospital[];
  copy: AppConfig["pages"]["admin"]["doctors"];
  errors: ErrorCopy;
  hospitalScoped?: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [hospitalId, setHospitalId] = useState(hospitals[0]?.id ?? "");
  const [department, setDepartment] = useState("");
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const hospitalName = (id: string) => hospitals.find((h) => h.id === id)?.name ?? id;

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    try {
      const doctor = hospitalScoped
        ? await api.createHospitalDoctor({
            name: name.trim(),
            email: email.trim(),
            department: department.trim()
          })
        : await api.createDoctor({
            name: name.trim(),
            email: email.trim(),
            hospitalId,
            department: department.trim()
          });
      toast.success(fill(copy.createdToast, { name: doctor.name }));
      setName("");
      setEmail("");
      setDepartment("");
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setCreating(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>, doctor: Doctor) {
    event.preventDefault();
    setBusyId(doctor.id);
    const form = new FormData(event.currentTarget);
    try {
      const updated = hospitalScoped
        ? await api.updateHospitalDoctor(doctor.id, {
            name: String(form.get("name") ?? ""),
            email: String(form.get("email") ?? ""),
            department: String(form.get("department") ?? "")
          })
        : await api.updateDoctor(doctor.id, {
            name: String(form.get("name") ?? ""),
            email: String(form.get("email") ?? ""),
            hospitalId: String(form.get("hospitalId") ?? ""),
            department: String(form.get("department") ?? ""),
            role: String(form.get("role") ?? "doctor") as "doctor" | "admin"
          });
      toast.success(fill(copy.savedToast, { name: updated.name }));
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(doctor: Doctor) {
    setBusyId(doctor.id);
    try {
      if (hospitalScoped) {
        await api.deleteHospitalDoctor(doctor.id);
      } else {
        await api.deleteDoctor(doctor.id);
      }
      toast.success(fill(copy.deletedToast, { name: doctor.name }));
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
            <label className="label" htmlFor="new-doctor-name">{copy.nameLabel}</label>
            <input className="input" id="new-doctor-name" value={name} required onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="new-doctor-email">{copy.emailLabel}</label>
            <input className="input" id="new-doctor-email" type="email" value={email} required onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="label" htmlFor="new-doctor-hospital">{copy.hospitalLabel}</label>
            <select className="input" id="new-doctor-hospital" value={hospitalId} required onChange={(e) => setHospitalId(e.target.value)}>
              {hospitals.map((hospital) => (
                <option key={hospital.id} value={hospital.id}>{hospital.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="label" htmlFor="new-doctor-dept">{copy.departmentLabel}</label>
            <input className="input" id="new-doctor-dept" value={department} required onChange={(e) => setDepartment(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={creating || !hospitalId}>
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
              {doctors.length === 0 ? (
                <tr>
                  <td colSpan={copy.headers.length}>
                    <EmptyState>{copy.description}</EmptyState>
                  </td>
                </tr>
              ) : (
                doctors.map((doctor) => {
                  const busy = busyId === doctor.id;
                  return (
                    <tr key={doctor.id}>
                      <td>
                        <code>{doctor.id}</code>
                      </td>
                      <td colSpan={6}>
                        <form className="inline-actions" onSubmit={(event) => save(event, doctor)}>
                          <input className="input" name="name" defaultValue={doctor.name} aria-label={copy.nameLabel} disabled={busy} />
                          <input className="input" name="email" type="email" defaultValue={doctor.email} aria-label={copy.emailLabel} disabled={busy} />
                          <select className="input" name="hospitalId" defaultValue={doctor.hospitalId} aria-label={copy.hospitalLabel} disabled={busy}>
                            {hospitals.map((hospital) => (
                              <option key={hospital.id} value={hospital.id}>{hospital.name}</option>
                            ))}
                          </select>
                          <span style={{ fontSize: "0.875rem", color: "var(--ink-secondary)" }}>{hospitalName(doctor.hospitalId)}</span>
                          <input className="input" name="department" defaultValue={doctor.department} aria-label={copy.departmentLabel} disabled={busy} />
                          <select className="input" name="role" defaultValue={doctor.role} aria-label={copy.roleLabel} disabled={busy}>
                            <option value="doctor">{copy.roleDoctor}</option>
                            <option value="admin">{copy.roleAdmin}</option>
                          </select>
                          <Badge variant={doctor.role === "admin" ? "warning" : "default"}>
                            {doctor.role === "admin" ? copy.roleAdmin : copy.roleDoctor}
                          </Badge>
                          <button type="submit" className="btn btn-sm btn-outline" disabled={busy}>
                            {busy ? copy.savingButton : copy.saveButton}
                          </button>
                          {confirmDeleteId === doctor.id ? (
                            <>
                              <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={() => remove(doctor)}>
                                {copy.deleteConfirmButton}
                              </button>
                              <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => setConfirmDeleteId(null)}>
                                {copy.cancelButton}
                              </button>
                            </>
                          ) : (
                            <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => setConfirmDeleteId(doctor.id)}>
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
