"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";
import { showTechNotes } from "@/lib/env";
import { Card } from "@/components/ui/primitives";

export function ForgetPatientButton({
  patientId,
  patientName,
  copy,
  common
}: {
  patientId: string;
  patientName: string;
  copy: AppConfig["pages"]["patientDetail"];
  common: AppConfig["common"];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => setMounted(true), []);

  async function erase() {
    setPending(true);
    try {
      const result = await api.deleteHistory(patientId);
      if (result.memoryErased === false) {
        toast.warning(
          showTechNotes
            ? common.toasts.historyDeletedMemoryUnavailable
            : common.toasts.historyDeletedPlain
        );
      } else {
        toast.success(
          showTechNotes ? common.toasts.historyDeleted : common.toasts.historyDeletedPlain
        );
      }
      setOpen(false);
      router.push("/patients");
      router.refresh();
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Card hover className="danger-zone-card">
        <div className="card-header">
          <h3 className="card-title" style={{ color: "var(--signal-danger)" }}>
            {copy.dangerTitle}
          </h3>
          {showTechNotes ? <p className="card-desc">{copy.dangerDescription}</p> : null}
        </div>
        <div className="card-body">
          <button
            type="button"
            className="btn btn-danger btn-full"
            onClick={() => setOpen(true)}
          >
            {copy.dangerButton}
          </button>
        </div>
      </Card>

      {open && mounted
        ? createPortal(
            <div className="modal-backdrop" role="presentation" onClick={() => setOpen(false)}>
              <div
                className="modal-card"
                role="dialog"
                aria-modal="true"
                aria-label={copy.dangerConfirmTitle}
                onClick={(event) => event.stopPropagation()}
              >
                <div className="card-header">
                  <h3 className="card-title">{copy.dangerConfirmTitle}</h3>
                  <p className="card-desc">
                    {copy.dangerConfirmBody.replace("{name}", patientName)}
                  </p>
                </div>
                <div className="card-footer">
                  <div className="modal-actions">
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setOpen(false)}
                      disabled={pending}
                    >
                      {copy.dangerConfirmNo}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={erase}
                      disabled={pending}
                    >
                      {copy.dangerConfirmYes}
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
