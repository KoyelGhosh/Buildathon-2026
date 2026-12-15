import { getConfig } from "@/lib/config/load";
import { listGrantedHospitals } from "@/lib/repositories/patients";
import { requirePatient } from "@/lib/session";
import { PatientHospitalsList } from "@/components/patient/PatientHospitalsList";
import { PageHeader } from "@/components/ui/primitives";

// Hospitals that currently hold this patient's consent, with immediate revoke.
export default async function PatientHospitalsPage() {
  const patient = await requirePatient();
  const config = getConfig();
  const copy = config.pages.patientPortal.hospitals;
  const hospitals = await listGrantedHospitals(patient.id);

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={copy.subtitle}
      />
      <PatientHospitalsList
        hospitals={hospitals}
        copy={copy}
        errors={config.common.errors}
      />
    </>
  );
}
