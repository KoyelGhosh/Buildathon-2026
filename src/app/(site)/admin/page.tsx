import { redirect } from "next/navigation";
import { getConfig } from "@/lib/config/load";
import { getMemoryUsage } from "@/lib/memory";
import { getSessionDoctor, isSessionAdmin } from "@/lib/session";
import { getDoctors } from "@/lib/repositories/doctors";
import { getAllConsents, getPatients } from "@/lib/repositories/patients";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { PageHeader } from "@/components/ui/primitives";

// Dashboard data is per-request session + database state.
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const doctor = await getSessionDoctor();
  const admin = await isSessionAdmin();
  if (!doctor && !admin) redirect("/login");
  if (!admin) redirect("/patients");

  const config = getConfig();
  const copy = config.pages.admin;

  const [doctors, patients, consents, memoryUsage] = await Promise.all([
    getDoctors(),
    getPatients(),
    getAllConsents(),
    getMemoryUsage()
  ]);
  const pending = doctors.filter((item) => !item.approved);

  // Clinical tabs obey consent: only patients consented to the doctor the
  // admin session acts through are listed there. The API re-checks consent per
  // request; this filter is only for the picker.
  const consentedPatients = doctor
    ? patients.filter((patient) =>
        consents.some(
          (consent) =>
            consent.patientId === patient.id &&
            consent.doctorId === doctor.id &&
            consent.granted
        )
      )
    : [];

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={copy.subtitle}
      />
      <AdminDashboard
        pending={pending}
        doctors={doctors}
        patients={patients}
        consents={consents}
        consentedPatients={consentedPatients}
        memoryUsage={memoryUsage}
        copy={copy}
        errors={config.common.errors}
      />
    </>
  );
}
