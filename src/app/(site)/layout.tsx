import { getConfig } from "@/lib/config/load";
import {
  getSessionDoctor,
  getSessionHospital,
  getSessionPatient,
  getSessionRole
} from "@/lib/session";
import type { NavSession } from "@/components/shell/SiteNav";
import type { NavAudience } from "@/lib/nav-items";
import { SiteNav } from "@/components/shell/SiteNav";
import { SiteFooter } from "@/components/shell/SiteFooter";
import { Motion } from "@/components/ui/Motion";
import { adminLoginEnabled } from "@/lib/server/admin-auth";
import { getHospitals } from "@/lib/repositories/doctors";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const config = getConfig();
  const role = await getSessionRole();

  let session: NavSession | null = null;
  if (role === "hospital") {
    const hospital = await getSessionHospital();
    if (hospital) {
      session = { role, name: hospital.hospital.name, hospitalName: hospital.hospital.name };
    }
  } else if (role === "patient") {
    const patient = await getSessionPatient();
    if (patient) session = { role, name: patient.name, hospitalName: null };
  } else if (role === "admin") {
    const doctor = await getSessionDoctor();
    session = {
      role,
      name: "Administrator",
      hospitalName: doctor?.hospital.name ?? (await getHospitals())[0]?.name ?? config.brand.name
    };
  }

  const audience: NavAudience = session?.role ?? "signedOut";

  return (
    <>
      <SiteNav
        nav={config.navigation}
        brand={config.brand}
        theme={config.theme}
        session={session}
        adminLoginEnabled={adminLoginEnabled}
        signOutLabel={config.common.signOut}
        signedOutToast={config.common.toasts.signedOut}
      />
      <main className="container">{children}</main>
      <SiteFooter footer={config.footer} nav={config.navigation} audience={audience} />
      <Motion />
    </>
  );
}
