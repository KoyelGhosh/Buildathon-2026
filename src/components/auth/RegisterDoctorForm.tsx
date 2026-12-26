"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import type { AppConfig } from "@/lib/config/types";
import { ApiError, api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";

export function RegisterDoctorForm({
  copy,
  errors
}: {
  copy: AppConfig["pages"]["register"];
  errors: AppConfig["common"]["errors"];
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setPending(true);
    try {
      await api.registerDoctor({
        name: name.trim(),
        email: email.trim(),
        department: department.trim(),
        password
      });
      setDone(true);
      toast.success(copy.successTitle);
    } catch (error) {
      if (error instanceof ApiError && error.fields) setFieldErrors(error.fields);
      notifyError(error, errors);
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className="stack">
        <strong>{copy.successTitle}</strong>
        <p className="card-desc">{copy.successBody}</p>
        <Link href="/login" className="btn btn-primary" style={{ width: "fit-content" }}>
          {copy.successLinkLabel}
        </Link>
      </div>
    );
  }

  return (
    <form className="stack" onSubmit={submit}>
      <div className="form-group">
        <label className="label" htmlFor="register-name">
          {copy.nameLabel}
        </label>
        <input
          className="input"
          id="register-name"
          value={name}
          minLength={2}
          maxLength={120}
          onChange={(event) => setName(event.target.value)}
          required
        />
        {fieldErrors.name ? <span className="form-error">{fieldErrors.name}</span> : null}
      </div>
      <div className="form-group">
        <label className="label" htmlFor="register-email">
          {copy.emailLabel}
        </label>
        <input
          className="input"
          id="register-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        {fieldErrors.email ? <span className="form-error">{fieldErrors.email}</span> : null}
      </div>
      <div className="form-group">
        <label className="label" htmlFor="register-department">
          {copy.departmentLabel}
        </label>
        <input
          className="input"
          id="register-department"
          value={department}
          maxLength={120}
          onChange={(event) => setDepartment(event.target.value)}
          required
        />
        {fieldErrors.department ? (
          <span className="form-error">{fieldErrors.department}</span>
        ) : null}
      </div>
      <div className="form-group">
        <label className="label" htmlFor="register-password">
          {copy.passwordLabel}
        </label>
        <input
          className="input"
          id="register-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <span className="card-desc">{copy.passwordHint}</span>
        {fieldErrors.password ? (
          <span className="form-error">{fieldErrors.password}</span>
        ) : null}
      </div>
      <button type="submit" className="btn btn-primary btn-full" disabled={pending}>
        {pending ? copy.submittingLabel : copy.submitLabel}
      </button>
      <p className="card-desc">
        <strong>{copy.loginLinkLabel}</strong>{" "}
        <Link href="/login">{copy.loginLinkText}</Link>
      </p>
    </form>
  );
}
