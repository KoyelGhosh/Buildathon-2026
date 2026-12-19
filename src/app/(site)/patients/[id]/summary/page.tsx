import Link from "next/link";
import { notFound } from "next/navigation";
import { getConfig } from "@/lib/config/load";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getHospitalNames } from "@/lib/repositories/doctors";
import { getConsent, getPatient } from "@/lib/repositories/patients";
import { buildSummaryWithMemory } from "@/lib/memory";
import { requireHospital } from "@/lib/session";
import { ConsentGate } from "@/components/patients/ConsentGate";
import { SummaryPanel } from "@/components/summary/SummaryPanel";
import { Badge, PageHeader } from "@/components/ui/primitives";

export default async function SummaryPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const patient = await getPatient(id);
  if (!patient) notFound();

  const hospitalSession = await requireHospital();
  const config = getConfig();
  const copy = config.pages.summary;

  if (!(await getConsent(patient.id, hospitalSession.hospitalId))) {
    return (
      <ConsentGate
        title={copy.consentGateTitle}
        body={copy.consentGateBody}
        action={copy.consentGateAction}
        sentLabel={copy.consentGateSent}
        toastMessage={config.common.toasts.accessRequested}
        patientId={patient.id}
        patientName={patient.name}
        hospitalName={hospitalSession.hospital.name}
        errors={config.common.errors}
      />
    );
  }

  const [records, hospitalNames] = await Promise.all([
    getRecordSet(patient.id),
    getHospitalNames()
  ]);
  const latestVisit = records.visits[0] ?? null;
  const initial = await buildSummaryWithMemory(
    patient.id,
    records,
    latestVisit?.reason ?? config.memory.defaultCue,
    hospitalNames
  );

  return (
    <>
      <PageHeader
        badge={copy.badge}
        badgeVariant="warning"
        title={copy.titlePrefix}
        emphasis={copy.titleEmphasisTemplate
          .replace("{name}", patient.name)
          .replace("{age}", String(patient.age ?? "—"))}
        subtitle={`${copy.subtitleBefore}${hospitalSession.hospital.name}${copy.subtitleAfter}`}
        actions={
          <>
            <Link href={`/patients/${patient.id}`} className="btn btn-outline">
              {copy.backToProfileLabel}
            </Link>
            <Link href="/patients" className="btn btn-outline">
              {config.pages.patientDetail.backLabel}
            </Link>
            <Badge variant="warning">{hospitalSession.hospital.name}</Badge>
          </>
        }
      />
      <SummaryPanel
        patient={{
          id: patient.id,
          name: patient.name,
          age: patient.age,
          space: patient.space
        }}
        initial={initial}
        copy={copy}
        common={config.common}
        features={config.features}
      />
    </>
  );
}
