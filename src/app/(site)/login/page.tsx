import Link from "next/link";
import { redirect } from "next/navigation";
import { googleAuthConfigured } from "@/auth";
import { getConfig } from "@/lib/config/load";
import { showTechNotes } from "@/lib/env";
import { getSessionHospital, getSessionPatient, getSessionRole } from "@/lib/session";
import { SignInButton } from "@/components/auth/SignInButton";
import { HospitalSignInForm } from "@/components/auth/HospitalSignInForm";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AlertBox, Badge, Card, PageHeader } from "@/components/ui/primitives";

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=\.)\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const role = await getSessionRole();
  if (role === "patient") {
    const patient = await getSessionPatient();
    if (patient) redirect("/patient");
  }
  if (role === "admin") redirect("/admin");
  if (role === "hospital") {
    const hospital = await getSessionHospital();
    if (hospital) redirect(hospital.hospital.approved ? "/patients" : "/pending");
  }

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

      <div className="grid-2" data-scroll="zoom-in" style={{ maxWidth: "64rem", margin: "0 auto" }}>
        <Card className="auth-panel">
          <div className="card-header">
            <div className="login-brand">
              <BrandLogo size={48} />
              <div className="brand-meta">
                <div className="brand-name">{config.brand.name}</div>
                <div className="brand-tag">{config.brand.tagline}</div>
              </div>
            </div>
            <h2 className="card-title">{copy.patientPanelTitle}</h2>
            <p className="card-desc">{copy.patientPanelDescription}</p>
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
            ) : (
              <AlertBox variant="warning">{copy.oauthMissingTitle}</AlertBox>
            )}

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
          </div>
        </Card>

        <Card className="auth-panel">
          <div className="card-header">
            <h2 className="card-title">{copy.hospitalPanelTitle}</h2>
            <p className="card-desc">{copy.hospitalPanelDescription}</p>
          </div>
          <div className="card-body">
            <HospitalSignInForm
              emailLabel={copy.emailLabel}
              passwordLabel={copy.passwordLabel}
              buttonLabel={copy.hospitalButton}
              signingIn={copy.hospitalSigningIn}
              errorMessage={copy.hospitalError}
            />
            <p className="card-desc">
              <strong>{copy.registerLinkLabel}</strong>{" "}
              <Link href="/register">{copy.registerLinkText}</Link>
            </p>
          </div>
        </Card>
      </div>

      <div className="login-notes" style={{ maxWidth: "64rem", margin: "1rem auto 0" }}>
        <AlertBox variant="neutral">
          <div className="login-note-lines">
            {splitSentences(copy.helpText).map((sentence, index) => (
              <p key={`${index}-${sentence}`}>{sentence}</p>
            ))}
          </div>
        </AlertBox>
        {showTechNotes ? (
          <AlertBox variant="neutral">
            <div className="login-note-lines">
              {splitSentences(copy.securityNote).map((sentence, index) => (
                <p key={`${index}-${sentence}`}>{sentence}</p>
              ))}
            </div>
          </AlertBox>
        ) : null}
      </div>
    </>
  );
}
