"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Medicine } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";
import { Badge } from "@/components/ui/primitives";

type ClinicalCopy = AppConfig["pages"]["patientPortal"]["clinical"];

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

/** Patient-owned medicines table: dose correction, stop/reactivate and delete. */
export function MedicationTable({
  medicines,
  copy,
  common,
  deletedToast
}: {
  medicines: Medicine[];
  copy: ClinicalCopy["medicines"];
  common: AppConfig["common"];
  deletedToast: string;
}) {
  const router = useRouter();
  const [doses, setDoses] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setDoses(Object.fromEntries(medicines.map((medicine) => [medicine.id, medicine.dose])));
  }, [medicines]);

  async function saveDose(medicine: Medicine) {
    const next = (doses[medicine.id] ?? "").trim();
    if (!next || next === medicine.dose) return;
    setPending(medicine.id);
    try {
      const result = await api.updateMedicine(medicine.id, { dose: next });
      if (result.memoryStatus === common.status.memoryUnavailable) {
        toast.warning(common.toasts.savedMemoryUnavailable);
      } else {
        toast.success(common.toasts.medicineUpdated);
      }
      router.refresh();
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setPending(null);
    }
  }

  async function toggleStatus(medicine: Medicine) {
    const next = medicine.status === "active" ? "stopped" : "active";
    setPending(medicine.id);
    try {
      const result = await api.updateMedicine(medicine.id, { status: next });
      if (result.memoryStatus === common.status.memoryUnavailable) {
        toast.warning(common.toasts.savedMemoryUnavailable);
      } else {
        toast.success(
          next === "stopped"
            ? common.toasts.medicineStopped
            : common.toasts.medicineReactivated
        );
      }
      router.refresh();
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setPending(null);
    }
  }

  async function remove(medicine: Medicine) {
    setPending(medicine.id);
    try {
      const result = await api.deleteMedicine(medicine.id);
      if (result.memoryStatus === common.status.memoryUnavailable) {
        toast.warning(common.toasts.savedMemoryUnavailable);
      } else {
        toast.success(deletedToast);
      }
      setConfirmDeleteId(null);
      router.refresh();
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setPending(null);
    }
  }

  return (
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
          {medicines.length === 0 ? (
            <tr>
              <td colSpan={copy.headers.length}>{copy.noMedications}</td>
            </tr>
          ) : (
            medicines.map((medicine) => (
              <tr key={medicine.id}>
                <td>
                  <strong>{medicine.name}</strong>
                </td>
                <td>
                  <input
                    className="input table-input"
                    value={doses[medicine.id] ?? medicine.dose}
                    aria-label={fill(copy.doseAria, { name: medicine.name })}
                    onChange={(event) =>
                      setDoses((current) => ({
                        ...current,
                        [medicine.id]: event.target.value
                      }))
                    }
                    onBlur={() => saveDose(medicine)}
                    disabled={pending === medicine.id}
                  />
                </td>
                <td>{medicine.prescribedAt}</td>
                <td>
                  <Badge variant={medicine.status === "active" ? "success" : "default"}>
                    {medicine.status === "active"
                      ? common.status.active
                      : common.status.stopped}
                  </Badge>
                </td>
                <td>
                  {confirmDeleteId === medicine.id ? (
                    <div className="inline-actions">
                      <span style={{ fontSize: "0.875rem", color: "var(--signal-danger)" }}>
                        {copy.deleteConfirm}
                      </span>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        disabled={pending === medicine.id}
                        onClick={() => remove(medicine)}
                      >
                        {copy.deleteConfirmLabel}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        disabled={pending === medicine.id}
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        {copy.cancelLabel}
                      </button>
                    </div>
                  ) : (
                    <div className="inline-actions">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        disabled={pending === medicine.id}
                        onClick={() => toggleStatus(medicine)}
                      >
                        {medicine.status === "active"
                          ? copy.stopLabel
                          : copy.reactivateLabel}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline"
                        disabled={pending === medicine.id}
                        onClick={() => setConfirmDeleteId(medicine.id)}
                      >
                        {copy.deleteLabel}
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
