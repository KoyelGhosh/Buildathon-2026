"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Medicine } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";
import { Badge } from "@/components/ui/primitives";

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

export function MedicationTable({
  medicines,
  copy,
  common,
  hospitalNames
}: {
  medicines: Medicine[];
  copy: AppConfig["pages"]["patientDetail"];
  common: AppConfig["common"];
  hospitalNames: Record<string, string>;
}) {
  const router = useRouter();
  const [doses, setDoses] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<string | null>(null);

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

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {copy.medHeaders.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {medicines.length === 0 ? (
            <tr>
              <td colSpan={copy.medHeaders.length}>{copy.noMedications}</td>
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
                <td>
                  {hospitalNames[medicine.hospitalId] ?? medicine.hospitalId} ({medicine.prescribedAt})
                </td>
                <td>
                  <Badge variant={medicine.status === "active" ? "success" : "default"}>
                    {medicine.status === "active"
                      ? common.status.active
                      : common.status.stopped}
                  </Badge>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    disabled={pending === medicine.id}
                    onClick={() => toggleStatus(medicine)}
                  >
                    {medicine.status === "active" ? copy.stopLabel : copy.reactivateLabel}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
