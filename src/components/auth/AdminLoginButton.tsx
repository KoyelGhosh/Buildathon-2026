"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "react-toastify";
import { Icon } from "@/components/ui/Icon";
import type { AppConfig } from "@/lib/config/types";

type AdminCopy = Pick<
  AppConfig["navigation"],
  | "adminLoginLabel"
  | "adminTitle"
  | "adminUsernameLabel"
  | "adminPasswordLabel"
  | "adminButton"
  | "adminSigningIn"
  | "adminError"
  | "adminCancel"
>;

export function AdminLoginButton({ copy }: { copy: AdminCopy }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <>
      <button
        type="button"
        className="icon-btn admin-nav-btn"
        aria-label={copy.adminTitle}
        onClick={() => setOpen(true)}
      >
        <Icon name="shield" size={16} />
        <span>{copy.adminLoginLabel}</span>
      </button>

      {open && mounted
        ? createPortal(
            <div className="modal-backdrop" role="presentation" onClick={() => setOpen(false)}>
              <div
                className="modal-card admin-login-card"
                role="dialog"
                aria-modal="true"
                aria-label={copy.adminTitle}
                onClick={(event) => event.stopPropagation()}
              >
                <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    setPending(true);
                    const form = new FormData(event.currentTarget);
                    const result = await signIn("admin", {
                      username: String(form.get("username") ?? ""),
                      password: String(form.get("password") ?? ""),
                      redirect: false
                    });
                    if (result?.error) {
                      toast.error(copy.adminError);
                      setPending(false);
                      return;
                    }
                    setOpen(false);
                    router.push("/patients");
                    router.refresh();
                  }}
                >
                  <div className="card-header">
                    <h3 className="card-title">{copy.adminTitle}</h3>
                  </div>
                  <div className="card-body admin-login-fields">
                    <div className="form-group">
                      <label className="label" htmlFor="admin-username">
                        {copy.adminUsernameLabel}
                      </label>
                      <input
                        className="input"
                        id="admin-username"
                        name="username"
                        autoComplete="username"
                        required
                        autoFocus
                      />
                    </div>
                    <div className="form-group">
                      <label className="label" htmlFor="admin-password">
                        {copy.adminPasswordLabel}
                      </label>
                      <input
                        className="input"
                        id="admin-password"
                        name="password"
                        type="password"
                        autoComplete="current-password"
                        required
                      />
                    </div>
                  </div>
                  <div className="card-footer">
                    <div className="modal-actions">
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => setOpen(false)}
                        disabled={pending}
                      >
                        {copy.adminCancel}
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={pending}>
                        {pending ? copy.adminSigningIn : copy.adminButton}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
