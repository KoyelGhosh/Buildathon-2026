import Link from "next/link";
import { notFound } from "next/navigation";
import { getConfig } from "@/lib/config/load";
import { getPatient } from "@/lib/repositories/patients";
import { getConsent } from "@/lib/repositories/patients";
import { requireDoctor } from "@/lib/session";
import { ConsentGate } from "@/components/patients/ConsentGate";
import { SelectPatientOnMount } from "@/components/patients/SelectPatientOnMount";
import { VisitForm } from "@/components/visits/VisitForm";
import { Badge, PageHeader } from "@/components/ui/primitives";

export default async function NewVisitPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const patient = await getPatient(id);
  if (!patient) notFound();

  const doctor = await requireDoctor();
  const config = getConfig();
  const copy = config.pages.newVisit;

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

  return (
    <>
      <SelectPatientOnMount patientId={patient.id} />
      <PageHeader
        badge={copy.badge}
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
            <Badge variant="primary">{doctor.hospital.name}</Badge>
          </>
        }
      />
      <VisitForm
        patient={{ id: patient.id, name: patient.name, age: patient.age }}
        hospitalName={doctor.hospital.name}
        copy={copy}
        common={config.common}
        features={config.features}
      />
    </>
  );
}
