import Link from "next/link";
import { getConfig } from "@/lib/config/load";
import { requireHospital } from "@/lib/session";
import { listPatientsForHospital } from "@/lib/repositories/patients";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";

// Standalone summary entry point: pick a patient, then open their summary.
export default async function SummariesPage() {
  const hospitalSession = await requireHospital();
  const config = getConfig();
  const copy = config.pages.summaryHub;
  const patients = await listPatientsForHospital(hospitalSession.hospitalId);

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={copy.subtitle}
      />
      <Card scroll="zoom-in">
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
              {patients.length === 0 ? (
                <tr>
                  <td colSpan={copy.headers.length}>
                    <EmptyState>
                      <strong>{copy.emptyTitle}</strong>
                      <div>{copy.emptyBody}</div>
                    </EmptyState>
                  </td>
                </tr>
              ) : (
                patients.map((patient) => (
                  <tr key={patient.id}>
                    <td>
                      <code>{patient.id}</code>
                    </td>
                    <td>
                      <strong>{patient.name}</strong>
                    </td>
                    <td>
                      <Badge variant={patient.consent ? "success" : "default"}>
                        {patient.consent ? copy.consentedLabel : copy.notConsentedLabel}
                      </Badge>
                    </td>
                    <td>
                      {patient.consent ? (
                        <Link
                          href={`/patients/${patient.id}/summary`}
                          className="btn btn-sm btn-outline"
                        >
                          {copy.openLabel}
                        </Link>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
