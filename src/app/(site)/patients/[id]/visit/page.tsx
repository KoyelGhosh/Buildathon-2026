import Link from "next/link";
import { notFound } from "next/navigation";
import { getConfig } from "@/lib/config/load";
import { getDoctorsByHospital } from "@/lib/repositories/doctors";
import { getPatient } from "@/lib/repositories/patients";
import { getConsent } from "@/lib/repositories/patients";
import { requireHospital } from "@/lib/session";
import { ConsentGate } from "@/components/patients/ConsentGate";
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

  const hospitalSession = await requireHospital();
  const config = getConfig();
  const copy = config.pages.newVisit;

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

  const doctors = await getDoctorsByHospital(hospitalSession.hospitalId);

  return (
    <>
      <PageHeader
        badge={copy.badge}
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
            <Badge variant="primary">{hospitalSession.hospital.name}</Badge>
          </>
        }
      />
      <VisitForm
        patient={{ id: patient.id, name: patient.name, age: patient.age }}
        doctors={doctors.map((doctor) => ({ id: doctor.id, name: doctor.name }))}
        hospitalName={hospitalSession.hospital.name}
        copy={copy}
        common={config.common}
        features={config.features}
      />
    </>
  );
}
