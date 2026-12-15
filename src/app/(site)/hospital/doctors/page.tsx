import { getConfig } from "@/lib/config/load";
import { requireHospital } from "@/lib/session";
import { getDoctorsByHospital } from "@/lib/repositories/doctors";
import { DoctorsTab } from "@/components/admin/DoctorsTab";
import { PageHeader } from "@/components/ui/primitives";

// Hospital-scoped doctor directory. Doctors are names on patient records,
// not logins; this page manages only the signed-in hospital's doctors.
export default async function HospitalDoctorsPage() {
  const hospitalSession = await requireHospital();
  const config = getConfig();
  const copy = config.pages.hospitalDoctors;
  const doctors = await getDoctorsByHospital(hospitalSession.hospitalId);

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={copy.subtitle}
      />
      <DoctorsTab
        doctors={doctors}
        hospitals={[hospitalSession.hospital]}
        copy={config.pages.admin.doctors}
        errors={config.common.errors}
        hospitalScoped
      />
    </>
  );
}
