import Link from "next/link";
import { notFound } from "next/navigation";
import { getConfig } from "@/lib/config/load";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getHospitalNames } from "@/lib/repositories/doctors";
import { getConsent, getPatient } from "@/lib/repositories/patients";
import { requireDoctor } from "@/lib/session";
import { buildSummary } from "@/lib/summary";
import { ConsentGate } from "@/components/patients/ConsentGate";
import { SelectPatientOnMount } from "@/components/patients/SelectPatientOnMount";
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

  const doctor = await requireDoctor();
  const config = getConfig();
  const copy = config.pages.summary;

  if (!(await getConsent(patient.id, doctor.hospitalId))) {
    return (
      <ConsentGate
        title={copy.consentGateTitle}
        body={copy.consentGateBody}
        action={copy.consentGateAction}
        hospitalName={doctor.hospital.name}
      />
    );
  }

  const [records, hospitalNames] = await Promise.all([
    getRecordSet(patient.id),
    getHospitalNames()
  ]);
  const latestVisit = records.visits[0] ?? null;
  const initial = buildSummary(
    records,
    latestVisit?.reason ?? config.memory.defaultCue,
    hospitalNames
  );

  return (
    <>
      <SelectPatientOnMount patientId={patient.id} />
      <PageHeader
        badge={copy.badge}
        badgeVariant="warning"
        title={copy.titlePrefix}
        emphasis={copy.titleEmphasisTemplate
          .replace("{name}", patient.name)
          .replace("{age}", String(patient.age))}
        subtitle={`${copy.subtitleBefore}${doctor.hospital.name}${copy.subtitleAfter}`}
        actions={
          <>
            <Link href={`/patients/${patient.id}`} className="btn btn-outline">
              {copy.backToProfileLabel}
            </Link>
            <Link href="/patients" className="btn btn-outline">
              {config.pages.patientDetail.backLabel}
            </Link>
            <Badge variant="warning">{doctor.hospital.name}</Badge>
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
      />
    </>
  );
}
