import { getConfig } from "@/lib/config/load";
import { getRecordSet } from "@/lib/repositories/clinical";
import { getHospitalNames } from "@/lib/repositories/doctors";
import { getPatientProfile } from "@/lib/memory";
import { requirePatient } from "@/lib/session";
import { PatientProfileForm } from "@/components/patient/PatientProfileForm";
import { MemoryExportButton } from "@/components/patient/MemoryExportButton";
import { MemoryProfileCard } from "@/components/patients/MemoryProfileCard";
import { AlertBox, Badge, Card, PageHeader } from "@/components/ui/primitives";

// The signed-in patient's own profile. There is no route parameter: the row
// always comes from the session email, so a patient can never open another
// patient's page.
export default async function PatientProfilePage() {
  const patient = await requirePatient();
  const config = getConfig();
  const copy = config.pages.patientPortal.profile;
  const [records, hospitalNames] = await Promise.all([
    getRecordSet(patient.id),
    getHospitalNames()
  ]);
  const memoryProfile = await getPatientProfile(
    patient.id,
    patient.name,
    records,
    hospitalNames
  );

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
      <MemoryProfileCard
        profile={memoryProfile}
        copy={config.common.memoryProfile}
        status={config.common.status}
        subject={patient.name}
      />
      <Card hover>
        <div className="card-header">
          <h2 className="card-title">{copy.memoryExportTitle}</h2>
          <p className="card-desc">{copy.memoryExportDescription}</p>
        </div>
        <div className="card-body">
          <MemoryExportButton
            patientId={patient.id}
            copy={copy}
            errors={config.common.errors}
          />
        </div>
      </Card>
      <AlertBox variant="neutral">{copy.recordsNote}</AlertBox>
    </>
  );
}
