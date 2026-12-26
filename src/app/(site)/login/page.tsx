import Link from "next/link";
import { redirect } from "next/navigation";
import { googleAuthConfigured } from "@/auth";
import { getConfig } from "@/lib/config/load";
import { showTechNotes } from "@/lib/env";
import { getSessionDoctor, getSessionPatient, getSessionRole } from "@/lib/session";
import { SignInButton } from "@/components/auth/SignInButton";
import { PatientSignInForm } from "@/components/auth/PatientSignInForm";
import { DoctorSignInForm } from "@/components/auth/DoctorSignInForm";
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
  if (role === "doctor") {
    const doctor = await getSessionDoctor();
    if (doctor) redirect(doctor.approved ? "/patients" : "/pending");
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

            <PatientSignInForm
              emailLabel={copy.emailLabel}
              passwordLabel={copy.passwordLabel}
              buttonLabel={copy.patientButton}
              signingIn={copy.patientSigningIn}
              errorMessage={copy.patientError}
            />

            {googleAuthConfigured ? (
              <>
                <p className="card-desc" style={{ margin: "1rem 0 0.5rem" }}>
                  {copy.patientOrGoogle}
                </p>
                <SignInButton
                  label={copy.googleButton}
                  signingIn={copy.signingIn}
                  errorMessage={messages.default}
                />
              </>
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
            <h2 className="card-title">{copy.doctorPanelTitle}</h2>
            <p className="card-desc">{copy.doctorPanelDescription}</p>
          </div>
          <div className="card-body">
            <DoctorSignInForm
              emailLabel={copy.emailLabel}
              passwordLabel={copy.passwordLabel}
              buttonLabel={copy.doctorButton}
              signingIn={copy.doctorSigningIn}
              errorMessage={copy.doctorError}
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
