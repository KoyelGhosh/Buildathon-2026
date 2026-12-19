import { redirect } from "next/navigation";
import { getConfig } from "@/lib/config/load";
import { getSessionHospital } from "@/lib/session";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";

// Landing page for a signed-in hospital account that an administrator has not
// approved yet. Inside the (site) group so it keeps the SiteNav chrome; gated
// hospital pages redirect here via requireHospital().
export default async function PendingPage() {
  const hospital = await getSessionHospital();
  if (!hospital) redirect("/login");
  if (hospital.hospital.approved) redirect("/patients");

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
            <Badge variant="warning">{hospital.hospital.name}</Badge>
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
