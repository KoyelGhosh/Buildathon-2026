"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";
import { Card } from "@/components/ui/primitives";

type ClinicalCopy = AppConfig["pages"]["patientPortal"]["clinical"];

export function EraseHistoryButton({
  copy,
  common
}: {
  copy: ClinicalCopy;
  common: AppConfig["common"];
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);

  async function erase() {
    setPending(true);
    try {
      const result = await api.deleteOwnHistory();
      if (result.memoryErased) {
        toast.success(common.toasts.historyDeleted);
      } else {
        toast.warning(common.toasts.historyDeletedMemoryUnavailable);
      }
      setConfirming(false);
      router.refresh();
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setPending(false);
    }
  }

  return (
    <Card hover>
      <div className="card-header">
        <h2 className="card-title">{copy.eraseTitle}</h2>
        <p className="card-desc">{copy.eraseDescription}</p>
      </div>
      <div className="card-body">
        {confirming ? (
          <div className="stack">
            <strong>{copy.eraseConfirmTitle}</strong>
            <p className="card-desc">{copy.eraseConfirmBody}</p>
            <div className="inline-actions">
              <button
                type="button"
                className="btn btn-danger"
                disabled={pending}
                onClick={erase}
              >
                {copy.eraseConfirmYes}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                disabled={pending}
                onClick={() => setConfirming(false)}
              >
                {copy.eraseConfirmNo}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setConfirming(true)}
          >
            {copy.eraseButton}
          </button>
        )}
      </div>
    </Card>
  );
}
