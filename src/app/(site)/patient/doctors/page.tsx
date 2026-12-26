import { getConfig } from "@/lib/config/load";
import { getDoctorsForPicker } from "@/lib/repositories/doctors";
import { getConsentsForPatient } from "@/lib/repositories/patients";
import { requirePatient } from "@/lib/session";
import { PatientDoctorsList } from "@/components/patient/PatientDoctorsList";
import { PageHeader } from "@/components/ui/primitives";

// Approved doctors the signed-in patient can grant or revoke access for.
export default async function PatientDoctorsPage() {
  const patient = await requirePatient();
  const config = getConfig();
  const copy = config.pages.patientPortal.doctors;
  const [doctors, consents] = await Promise.all([
    getDoctorsForPicker(),
    getConsentsForPatient(patient.id)
  ]);
  const consentMap = Object.fromEntries(
    consents.map((consent) => [consent.doctorId, consent.granted])
  );

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={copy.subtitle}
      />
      <PatientDoctorsList
        doctors={doctors}
        consents={consentMap}
        copy={copy}
        errors={config.common.errors}
      />
    </>
  );
}
