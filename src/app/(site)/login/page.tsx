import { redirect } from "next/navigation";
import { googleAuthConfigured } from "@/auth";
import { getConfig } from "@/lib/config/load";
import { showTechNotes } from "@/lib/env";
import { getSessionDoctor } from "@/lib/session";
import { SignInButton } from "@/components/auth/SignInButton";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AlertBox, Badge, Card, PageHeader } from "@/components/ui/primitives";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const doctor = await getSessionDoctor();
  if (doctor) redirect("/patients");

  const config = getConfig();
  const copy = config.pages.login;
  const params = await searchParams;
  const errorKey = typeof params.error === "string" ? params.error : undefined;
  const messages = copy.errorMessages as Record<string, string>;
  const errorMessage = errorKey ? messages[errorKey] ?? messages.default : null;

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
              <BrandLogo size={56} />
              <div>
                <div className="brand-name">{config.brand.name}</div>
                <div className="brand-tag">{config.brand.tagline}</div>
              </div>
            </div>
            <h2 className="card-title">{copy.panelTitle}</h2>
            <p className="card-desc">{copy.panelDescription}</p>
          </div>
          <div className="card-body">
            {errorMessage ? <AlertBox variant="danger">{errorMessage}</AlertBox> : null}

            {googleAuthConfigured ? (
              <SignInButton
                label={copy.googleButton}
                signingIn={copy.signingIn}
                errorMessage={messages.default}
              />
            ) : showTechNotes ? (
              <AlertBox variant="warning" title={copy.oauthMissingTitle}>
                {copy.oauthMissingBody}
              </AlertBox>
            ) : null}

            {showTechNotes ? (
              <AlertBox variant="neutral">{copy.securityNote}</AlertBox>
            ) : null}

            {!googleAuthConfigured && showTechNotes ? (
              <div className="stack-sm">
                <strong>{copy.setupTitle}</strong>
                <ol className="notice-list">
                  {copy.setupSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            ) : null}

            <p className="card-desc">
              <strong>{copy.helpLabel}</strong> {copy.helpText}
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
