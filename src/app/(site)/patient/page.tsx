import { getConfig } from "@/lib/config/load";
import { requirePatient } from "@/lib/session";
import { PatientProfileForm } from "@/components/patient/PatientProfileForm";
import { AlertBox, Badge, PageHeader } from "@/components/ui/primitives";

// The signed-in patient's own profile. There is no route parameter: the row
// always comes from the session email, so a patient can never open another
// patient's page.
export default async function PatientProfilePage() {
  const patient = await requirePatient();
  const config = getConfig();
  const copy = config.pages.patientPortal.profile;

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={copy.subtitle}
        actions={<Badge variant="primary">{patient.id}</Badge>}
      />
      <PatientProfileForm
        patient={patient}
        copy={copy}
        errors={config.common.errors}
      />
      <AlertBox variant="neutral">{copy.recordsNote}</AlertBox>
    </>
  );
}
