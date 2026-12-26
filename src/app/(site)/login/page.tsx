import Link from "next/link";
import { redirect } from "next/navigation";
import { googleAuthConfigured } from "@/auth";
import { getConfig } from "@/lib/config/load";
import { showTechNotes } from "@/lib/env";
import { getSessionDoctor, getSessionPatient, getSessionRole } from "@/lib/session";
import { SignInButton } from "@/components/auth/SignInButton";
import { PatientSignInForm } from "@/components/auth/PatientSignInForm";
import { DoctorSignInForm } from "@/components/auth/DoctorSignInForm";
import { AlertBox, Badge, Card, PageHeader } from "@/components/ui/primitives";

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
            <h2 className="card-title">{copy.patientPanelTitle}</h2>
            <p className="card-desc">{copy.patientPanelDescription}</p>
          </div>
          <div className="card-body">
            {errorMessage ? <AlertBox variant="danger">{errorMessage}</AlertBox> : null}

            <p className="card-desc" style={{ marginBottom: "0.5rem" }}>
              <a
                href="https://github.com/KoyelGhosh/Buildathon-2026/blob/main/src/data/seed/credentials/patients.csv"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "var(--signal-danger)", fontWeight: 600 }}
              >
                {copy.patientDemoLink}
              </a>
            </p>

            <PatientSignInForm
              emailLabel={copy.emailLabel}
              passwordLabel={copy.passwordLabel}
              buttonLabel={copy.patientButton}
              signingIn={copy.patientSigningIn}
              errorMessage={copy.patientError}
            />
            <p className="card-desc">
              <strong>{copy.patientRegisterLinkLabel}</strong>{" "}
              <Link href="/register/patient">{copy.patientRegisterLinkText}</Link>
            </p>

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
            <p className="card-desc" style={{ marginBottom: "0.5rem" }}>
              <a
                href="https://github.com/KoyelGhosh/Buildathon-2026/blob/main/src/data/seed/credentials/doctors.csv"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "var(--signal-danger)", fontWeight: 600 }}
              >
                {copy.doctorDemoLink}
              </a>
            </p>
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

    </>
  );
}
