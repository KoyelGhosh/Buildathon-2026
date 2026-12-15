import { getConfig } from "@/lib/config/load";
import { showTechNotes } from "@/lib/env";
import { listPatientsForHospital } from "@/lib/repositories/patients";
import { requireDoctor } from "@/lib/session";
import { PatientsTable } from "@/components/patients/PatientsTable";
import { AlertBox, Badge, PageHeader } from "@/components/ui/primitives";

export default async function PatientsPage() {
  const doctor = await requireDoctor();
  const config = getConfig();
  const copy = config.pages.patients;
  const patients = await listPatientsForHospital(doctor.hospitalId);

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={showTechNotes ? copy.subtitle : undefined}
        actions={
          <Badge>
            {copy.activeHospitalLabel}: <strong style={{ marginLeft: 4 }}>{doctor.hospital.name}</strong>
          </Badge>
        }
      />
      <PatientsTable
        patients={patients}
        copy={copy}
        common={config.common}
        hospitalName={doctor.hospital.name}
      />
      <AlertBox variant="neutral">{copy.consentRequiredNote}</AlertBox>
    </>
  );
}
