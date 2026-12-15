import { getConfig } from "@/lib/config/load";
import { requireDoctor } from "@/lib/session";
import { listPatientsForHospital } from "@/lib/repositories/patients";
import { NewVisitHub } from "@/components/visits/NewVisitHub";
import { PageHeader } from "@/components/ui/primitives";

// Standalone new-visit entry point: pick a consented patient, then record
// the visit with the same form used on the per-patient page.
export default async function NewVisitHubPage() {
  const doctor = await requireDoctor();
  const config = getConfig();
  const hubCopy = config.pages.newVisitHub;
  const patients = await listPatientsForHospital(doctor.hospitalId);
  const consented = patients
    .filter((patient) => patient.consent)
    .map((patient) => ({ id: patient.id, name: patient.name, age: patient.age }));

  return (
    <>
      <PageHeader
        badge={hubCopy.badge}
        title={hubCopy.titleBefore}
        emphasis={hubCopy.titleEmphasis}
        subtitle={hubCopy.subtitle}
      />
      <NewVisitHub
        patients={consented}
        hospitalName={doctor.hospital.name}
        copy={config.pages.newVisit}
        hubCopy={hubCopy}
        common={config.common}
        features={config.features}
      />
    </>
  );
}
