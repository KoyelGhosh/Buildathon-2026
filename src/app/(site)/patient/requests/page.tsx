import { getConfig } from "@/lib/config/load";
import { listPendingRequestsForPatient } from "@/lib/repositories/approvals";
import { requirePatient } from "@/lib/session";
import { PatientRequestsList } from "@/components/patient/PatientRequestsList";
import { PageHeader } from "@/components/ui/primitives";

// Requests the signed-in patient must decide. Hospital access and visit
// submissions both wait here until the patient approves them.
export default async function PatientRequestsPage() {
  const patient = await requirePatient();
  const config = getConfig();
  const copy = config.pages.patientPortal.requests;
  const requests = await listPendingRequestsForPatient(patient.id);

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={copy.subtitle}
      />
      <PatientRequestsList
        requests={requests}
        copy={copy}
        errors={config.common.errors}
      />
    </>
  );
}
