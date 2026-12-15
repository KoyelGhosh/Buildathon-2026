"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import type { AppConfig } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

export function RequestAccessButton({
  patientId,
  patientName,
  label,
  sentLabel,
  toastMessage,
  errors
}: {
  patientId: string;
  patientName: string;
  label: string;
  sentLabel: string;
  toastMessage: string;
  errors: AppConfig["common"]["errors"];
}) {
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function request() {
    setPending(true);
    try {
      await api.requestAccess(patientId);
      setSent(true);
      toast.success(fill(toastMessage, { patient: patientName }));
    } catch (error) {
      notifyError(error, errors);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      className="btn btn-primary"
      style={{ width: "fit-content" }}
      disabled={pending || sent}
      onClick={request}
    >
      {sent ? sentLabel : label}
    </button>
  );
}
