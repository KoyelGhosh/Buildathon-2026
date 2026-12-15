import { getConfig } from "@/lib/config/load";
import { getSessionDoctor, isSessionAdmin } from "@/lib/session";
import { SiteNav } from "@/components/shell/SiteNav";
import { SiteFooter } from "@/components/shell/SiteFooter";
import { Motion } from "@/components/ui/Motion";
import { adminLoginEnabled } from "@/lib/server/admin-auth";
import { getHospitals } from "@/lib/repositories/doctors";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const config = getConfig();
  const doctor = await getSessionDoctor();
  const isAdmin = await isSessionAdmin();
  // Bootstrap admin (no doctor rows yet) has no doctor to display; label the
  // session with the first hospital name so nav/sign-out still render.
  const displayDoctor = doctor
    ? { name: doctor.name, hospitalName: doctor.hospital.name }
    : isAdmin
      ? {
          name: "Administrator",
          hospitalName: (await getHospitals())[0]?.name ?? config.brand.name
        }
      : null;

  return (
    <>
      <SiteNav
        nav={config.navigation}
        brand={config.brand}
        theme={config.theme}
        doctor={displayDoctor}
        isAdmin={isAdmin}
        adminLoginEnabled={adminLoginEnabled}
        signOutLabel={config.common.signOut}
        signedOutToast={config.common.toasts.signedOut}
      />
      <main className="container">{children}</main>
      <SiteFooter footer={config.footer} nav={config.navigation} signedIn={Boolean(displayDoctor)} />
      <Motion />
    </>
  );
}
