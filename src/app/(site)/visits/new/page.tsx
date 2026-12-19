import { getConfig } from "@/lib/config/load";
import { requireHospital } from "@/lib/session";
import { getDoctorsByHospital } from "@/lib/repositories/doctors";
import { listPatientsForHospital } from "@/lib/repositories/patients";
import { NewVisitHub } from "@/components/visits/NewVisitHub";
import { PageHeader } from "@/components/ui/primitives";

// Standalone new-visit entry point: pick a consented patient, then record
// the visit with the same form used on the per-patient page.
export default async function NewVisitHubPage() {
  const hospitalSession = await requireHospital();
  const config = getConfig();
  const hubCopy = config.pages.newVisitHub;
  const [patients, doctors] = await Promise.all([
    listPatientsForHospital(hospitalSession.hospitalId),
    getDoctorsByHospital(hospitalSession.hospitalId)
  ]);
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
        doctors={doctors.map((doctor) => ({ id: doctor.id, name: doctor.name }))}
        hospitalName={hospitalSession.hospital.name}
        copy={config.pages.newVisit}
        hubCopy={hubCopy}
        common={config.common}
        features={config.features}
      />
    </>
  );
}
