import { redirect } from "next/navigation";
import { getConfig } from "@/lib/config/load";
import { getSessionDoctor } from "@/lib/session";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";

// Landing page for a signed-in doctor account that an administrator has not
// approved yet. Inside the (site) group so it keeps the SiteNav chrome; gated
// doctor pages redirect here via requireDoctor().
export default async function PendingPage() {
  const doctor = await getSessionDoctor();
  if (!doctor) redirect("/login");
  if (doctor.approved) redirect("/patients");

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
            <Badge variant="warning">
              {doctor.name} · {doctor.department}
            </Badge>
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
