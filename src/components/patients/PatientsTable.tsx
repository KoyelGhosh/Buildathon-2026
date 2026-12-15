"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import type { AppConfig, Patient } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError, selectPatient } from "@/lib/client/notify";
import { showTechNotes } from "@/lib/env";
import { Badge, Card, EmptyState, Switch } from "@/components/ui/primitives";

type Row = Patient & { consent: boolean };

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

export function PatientsTable({
  patients,
  copy,
  common,
  hospitalName
}: {
  patients: Row[];
  copy: AppConfig["pages"]["patients"];
  common: AppConfig["common"];
  hospitalName: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return patients;
    return patients.filter(
      (patient) =>
        patient.name.toLowerCase().includes(term) ||
        patient.id.toLowerCase().includes(term)
    );
  }, [patients, query]);

  function openPatient(patient: Row) {
    selectPatient(patient.id);
    router.push(`/patients/${patient.id}`);
  }

  async function toggleConsent(patient: Row) {
    setPending(patient.id);
    try {
      await api.updateConsent(patient.id, !patient.consent);
      toast.success(
        fill(
          patient.consent ? common.toasts.consentRevoked : common.toasts.consentGranted,
          { patient: patient.name, hospital: hospitalName }
        )
      );
      router.refresh();
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setPending(null);
    }
  }

  return (
    <Card scroll="zoom-in">
      <div className="card-header">
        <div className="card-header-row">
          <div>
            <h2 className="card-title">{copy.tableTitle}</h2>
            {showTechNotes ? <p className="card-desc">{copy.tableDescription}</p> : null}
          </div>
          <input
            className="input filter-input"
            placeholder={copy.filterPlaceholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={copy.filterPlaceholder}
          />
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {(showTechNotes
                ? copy.headers
                : copy.headers.filter((_, index) => index !== 3)
              ).map((header) => (
                <th key={header}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={showTechNotes ? copy.headers.length : copy.headers.length - 1}>
                  <EmptyState>
                    <strong>{copy.emptyTitle}</strong>
                    <div>{copy.emptyBody}</div>
                  </EmptyState>
                </td>
              </tr>
            ) : (
              filtered.map((patient) => (
                <tr
                  key={patient.id}
                  style={{ cursor: "pointer" }}
                  onClick={(event) => {
                    if (
                      (event.target as HTMLElement).closest(
                        "a, button, input, [role='switch']"
                      )
                    ) {
                      return;
                    }
                    openPatient(patient);
                  }}
                >
                  <td>
                    <code>{patient.id}</code>
                  </td>
                  <td>
                    <strong>{patient.name}</strong>
                    <div style={{ fontSize: "0.875rem", color: "var(--ink-secondary)" }}>
                      {patient.summary || copy.conditionFallback}
                    </div>
                  </td>
                  <td>{patient.age}</td>
                  {showTechNotes ? (
                    <td>
                      <code>{patient.space}</code>
                    </td>
                  ) : null}
                  <td>
                    <div className="inline-actions">
                      <Switch
                        checked={patient.consent}
                        disabled={pending === patient.id}
                        onToggle={() => toggleConsent(patient)}
                        ariaLabel={fill(copy.consentLabels.toggleAria, {
                          hospital: hospitalName
                        })}
                      />
                      <Badge variant={patient.consent ? "success" : "default"}>
                        {patient.consent
                          ? copy.consentLabels.granted
                          : copy.consentLabels.revoked}
                      </Badge>
                    </div>
                  </td>
                  <td>
                    <div className="inline-actions">
                      <Link
                        href={`/patients/${patient.id}`}
                        className="btn btn-sm btn-outline"
                        onClick={() => selectPatient(patient.id)}
                      >
                        {copy.actions.history}
                      </Link>
                      <Link
                        href={`/patients/${patient.id}/summary`}
                        className="btn btn-sm btn-primary"
                        onClick={() => selectPatient(patient.id)}
                      >
                        {copy.actions.summary}
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
