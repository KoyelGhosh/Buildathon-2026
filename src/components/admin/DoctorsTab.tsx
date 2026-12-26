"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Doctor } from "@/lib/config/types";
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
  copy,
  errors
}: {
  doctors: Doctor[];
  copy: AppConfig["pages"]["admin"]["doctors"];
  errors: ErrorCopy;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [role, setRole] = useState<"doctor" | "admin">("doctor");
  const [password, setPassword] = useState("");
  const [approved, setApproved] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    try {
      const doctor = await api.createDoctor({
        name: name.trim(),
        email: email.trim(),
        department: department.trim(),
        role,
        password,
        approved
      });
      toast.success(fill(copy.createdToast, { name: doctor.name }));
      setName("");
      setEmail("");
      setDepartment("");
      setRole("doctor");
      setPassword("");
      setApproved(true);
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
    const nextPassword = String(form.get("password") ?? "").trim();
    try {
      const updated = await api.updateDoctor(doctor.id, {
        name: String(form.get("name") ?? "").trim(),
        email: String(form.get("email") ?? "").trim(),
        department: String(form.get("department") ?? "").trim(),
        role: String(form.get("role") ?? "doctor") as "doctor" | "admin",
        ...(nextPassword ? { password: nextPassword } : {})
      });
      toast.success(fill(copy.savedToast, { name: updated.name }));
      router.refresh();
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setBusyId(null);
    }
  }

  async function setDoctorApproval(doctor: Doctor, next: boolean) {
    setBusyId(doctor.id);
    try {
      const updated = await api.updateDoctor(doctor.id, { approved: next });
      toast.success(fill(copy.savedToast, { name: updated.name }));
      setConfirmRevokeId(null);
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
      await api.deleteDoctor(doctor.id);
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
              <label className="label" htmlFor="new-doctor-dept">{copy.departmentLabel}</label>
              <input className="input" id="new-doctor-dept" value={department} required onChange={(e) => setDepartment(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="new-doctor-role">{copy.roleLabel}</label>
              <select className="select" id="new-doctor-role" value={role} onChange={(e) => setRole(e.target.value as "doctor" | "admin")}>
                <option value="doctor">{copy.roleDoctor}</option>
                <option value="admin">{copy.roleAdmin}</option>
              </select>
            </div>
            <div className="form-group">
              <label className="label" htmlFor="new-doctor-password">{copy.passwordLabel}</label>
              <input className="input" id="new-doctor-password" type="password" minLength={8} maxLength={128} autoComplete="new-password" value={password} required onChange={(e) => setPassword(e.target.value)} />
              <span className="card-desc">{copy.passwordHint}</span>
            </div>
            <div className="form-group">
              <label className="label" htmlFor="new-doctor-approved">
                <input id="new-doctor-approved" type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} />{" "}
                {copy.approvedLabel}
              </label>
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
                          <input className="input" name="name" defaultValue={doctor.name} aria-label={copy.nameLabel} disabled={busy} required />
                          <input className="input" name="email" type="email" defaultValue={doctor.email} aria-label={copy.emailLabel} disabled={busy} required />
                          <input className="input" name="department" defaultValue={doctor.department} aria-label={copy.departmentLabel} disabled={busy} required />
                          <select className="input" name="role" defaultValue={doctor.role} aria-label={copy.roleLabel} disabled={busy}>
                            <option value="doctor">{copy.roleDoctor}</option>
                            <option value="admin">{copy.roleAdmin}</option>
                          </select>
                          <input className="input" name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" placeholder={copy.passwordOptionalHint} aria-label={copy.passwordLabel} disabled={busy} />
                          <Badge variant={doctor.approved ? "success" : "warning"}>
                            {doctor.approved ? copy.approvedLabel : copy.pendingLabel}
                          </Badge>
                          <button type="submit" className="btn btn-sm btn-outline" disabled={busy}>
                            {busy ? copy.savingButton : copy.saveButton}
                          </button>
                          {doctor.approved ? (
                            confirmRevokeId === doctor.id ? (
                              <>
                                <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={() => setDoctorApproval(doctor, false)}>
                                  {copy.confirmRevokeButton}
                                </button>
                                <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => setConfirmRevokeId(null)}>
                                  {copy.cancelButton}
                                </button>
                              </>
                            ) : (
                              <button type="button" className="btn btn-sm btn-outline" disabled={busy} onClick={() => setConfirmRevokeId(doctor.id)}>
                                {copy.revokeButton}
                              </button>
                            )
                          ) : (
                            <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={() => setDoctorApproval(doctor, true)}>
                              {copy.restoreButton}
                            </button>
                          )}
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
