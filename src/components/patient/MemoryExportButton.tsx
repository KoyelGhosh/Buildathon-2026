"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import type { AppConfig } from "@/lib/config/types";
import { ApiError } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";

export function MemoryExportButton({
  patientId,
  copy,
  errors
}: {
  patientId: string;
  copy: AppConfig["pages"]["patientPortal"]["profile"];
  errors: AppConfig["common"]["errors"];
}) {
  const [pending, setPending] = useState(false);

  async function download() {
    setPending(true);
    try {
      const response = await fetch("/api/patient/memory/export", { cache: "no-store" });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { code?: string; fields?: Record<string, string> };
        } | null;
        throw new ApiError(
          body?.error?.code ?? "UNKNOWN",
          response.status,
          body?.error?.fields
        );
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `mycuresync-memory-${patientId}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success(copy.downloadedToast);
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      className="btn btn-secondary"
      onClick={download}
      disabled={pending}
    >
      {pending ? copy.downloadingButton : copy.downloadButton}
    </button>
  );
}
