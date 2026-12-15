import { getConfig } from "@/lib/config/load";
import { getSessionDoctor, isSessionAdmin } from "@/lib/session";
import { SiteNav } from "@/components/shell/SiteNav";
import { SiteFooter } from "@/components/shell/SiteFooter";
import { Motion } from "@/components/ui/Motion";
import { adminLoginEnabled } from "@/lib/server/admin-auth";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const config = getConfig();
  const doctor = await getSessionDoctor();
  const isAdmin = await isSessionAdmin();

  return (
    <>
      <SiteNav
        nav={config.navigation}
        brand={config.brand}
        theme={config.theme}
        doctor={
          doctor
            ? { name: doctor.name, hospitalName: doctor.hospital.name }
            : null
        }
        isAdmin={isAdmin}
        adminLoginEnabled={adminLoginEnabled}
        signOutLabel={config.common.signOut}
        signedOutToast={config.common.toasts.signedOut}
        selectPatientMessage={config.common.toasts.selectPatient}
      />
      <main className="container">{children}</main>
      <SiteFooter footer={config.footer} nav={config.navigation} />
      <Motion />
    </>
  );
}
