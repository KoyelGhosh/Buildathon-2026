import { redirect } from "next/navigation";
import { getConfig } from "@/lib/config/load";
import { getSessionDoctor, isSessionAdmin } from "@/lib/session";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";

// Landing page for signed-in doctors whose hospital is not approved yet.
// Inside the (site) group so it keeps the SiteNav/SiteLayout chrome (and the
// Motion scroll-reveal observer from the site layout). The site layout only
// reads the optional session doctor, so there is no redirect loop; gated
// pages redirect here via requireDoctor().
export default async function PendingPage() {
  const doctor = await getSessionDoctor();
  if (!doctor) redirect("/login");
  if (await isSessionAdmin()) redirect("/admin");
  if (doctor.hospital.approved) redirect("/patients");

  const config = getConfig();
  const copy = config.pages.pending;

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={copy.subtitle}
      />

      <div className="auth-wrap" data-scroll="zoom-in">
        <Card className="auth-panel">
          <div className="card-header">
            <h2 className="card-title">{copy.panelTitle}</h2>
            <p className="card-desc">{copy.panelDescription}</p>
          </div>
          <div className="card-body">
            <Badge variant="warning">{doctor.hospital.name}</Badge>
            <p className="card-desc">
              <strong>{copy.helpLabel}</strong> {copy.helpText}
            </p>
            <SignOutButton
              label={config.common.signOut}
              toastMessage={config.common.toasts.signedOut}
            />
          </div>
        </Card>
      </div>
    </>
  );
}
