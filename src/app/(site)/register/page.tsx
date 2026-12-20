import { redirect } from "next/navigation";
import { getConfig } from "@/lib/config/load";
import { getSessionRole } from "@/lib/session";
import { RegisterHospitalForm } from "@/components/auth/RegisterHospitalForm";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";

// Public hospital self-registration. The new account starts unapproved and
// appears in the existing admin approval queue.
export default async function RegisterPage() {
  const role = await getSessionRole();
  if (role) redirect(role === "patient" ? "/patient" : role === "admin" ? "/admin" : "/patients");

  const config = getConfig();
  const copy = config.pages.register;

  return (
    <>
      <PageHeader
        badge={copy.badge}
        title={copy.titleBefore}
        emphasis={copy.titleEmphasis}
        subtitle={copy.subtitle}
        actions={<Badge variant="danger">{config.meta.disclaimer}</Badge>}
      />

      <div className="auth-wrap" data-scroll="zoom-in">
        <Card className="auth-panel">
          <div className="card-header">
            <div className="login-brand">
              <BrandLogo size={48} />
              <div className="brand-meta">
                <div className="brand-name">{config.brand.name}</div>
                <div className="brand-tag">{config.brand.tagline}</div>
              </div>
            </div>
            <h2 className="card-title">{copy.panelTitle}</h2>
            <p className="card-desc">{copy.panelDescription}</p>
          </div>
          <div className="card-body">
            <RegisterHospitalForm copy={copy} errors={config.common.errors} />
          </div>
        </Card>
      </div>
    </>
  );
}
