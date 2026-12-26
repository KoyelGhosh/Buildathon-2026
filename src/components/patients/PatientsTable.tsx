"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { AppConfig, Patient } from "@/lib/config/types";
import { showTechNotes } from "@/lib/env";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";

type Row = Patient & { consent: boolean };

export function PatientsTable({
  patients,
  copy
}: {
  patients: Row[];
  copy: AppConfig["pages"]["patients"];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return patients;
    return patients.filter(
      (patient) =>
        patient.name.toLowerCase().includes(term) ||
        patient.id.toLowerCase().includes(term)
    );
  }, [patients, query]);

  const columns = showTechNotes
    ? copy.headers
    : copy.headers.filter((_, index) => index !== 3);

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
              {columns.map((header) => (
                <th key={header}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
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
                    router.push(`/patients/${patient.id}`);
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
                  <td>{patient.age ?? "—"}</td>
                  {showTechNotes ? (
                    <td>
                      <code>{patient.space}</code>
                    </td>
                  ) : null}
                  <td>
                    <div className="inline-actions">
                      <Badge variant="success">{copy.consentLabels.granted}</Badge>
                      <Link
                        href={`/patients/${patient.id}`}
                        className="btn btn-sm btn-outline"
                      >
                        {copy.actions.history}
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
