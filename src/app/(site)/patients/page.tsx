import { getConfig } from "@/lib/config/load";
import { showTechNotes } from "@/lib/env";
import { listPatientsForDoctor } from "@/lib/repositories/patients";
import { requireDoctor } from "@/lib/session";
import { PatientsTable } from "@/components/patients/PatientsTable";
import { AlertBox, Badge, PageHeader } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

// Doctor workspace: only patients who currently grant this doctor consent.
export default async function PatientsPage() {
  const session = await requireDoctor();
  const config = getConfig();
  const copy = config.pages.patients;
  const patients = await listPatientsForDoctor(session.doctor.id);
  const rows = patients.map((patient) => ({ ...patient, consent: true }));

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={showTechNotes ? copy.subtitle : undefined}
        actions={
          <Badge>
            {copy.activeDoctorLabel}:{" "}
            <strong style={{ marginLeft: 4 }}>{session.doctor.name}</strong>
          </Badge>
        }
      />
      <PatientsTable patients={rows} copy={copy} />
      <AlertBox variant="neutral">{copy.consentRequiredNote}</AlertBox>
    </>
  );
}
