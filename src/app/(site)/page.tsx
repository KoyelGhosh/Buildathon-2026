import Link from "next/link";
import { getConfig } from "@/lib/config/load";
import { showTechNotes } from "@/lib/env";
import { getPatients } from "@/lib/repositories/patients";
import { getRecordSet } from "@/lib/repositories/clinical";
import { AlertBox, Badge, Card } from "@/components/ui/primitives";

// Overview telemetry comes from PostgreSQL, so render per request instead
// of prerendering database results at build time.
export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const config = getConfig();
  const overview = config.pages.overview;
  const patients = await getPatients();
  const telemetry = overview.telemetry;
  const featured = patients.find((patient) => patient.id === telemetry.patientId) ?? patients[0];
  const featuredRecords = featured ? await getRecordSet(featured.id) : null;
  const featuredAllergy = featuredRecords?.allergies[0];
  const featuredTest = featuredRecords?.tests
    .filter((test) => test.status === "completed")
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  function metricValue(source: string, value: string): string {
    if (source === "patientCount") return String(patients.length).padStart(2, "0");
    if (source === "repeatWindow") return `${config.alerts.repeatTestWindowDays}d`;
    return value;
  }

  return (
    <>
      <section className="hero-stage" data-scroll="zoom-in">
        <div className="hero-orb" data-parallax="0.14" />
        <div style={{ position: "relative", zIndex: 2 }}>
          <div className="badge-row">
            {overview.badges.map((badge) => (
              <Badge key={badge.label} variant={badge.variant as "primary" | "success"}>
                {badge.label}
              </Badge>
            ))}
          </div>
          <h1 className="hero-headline">
            {overview.headline.before}
            <span className="editorial-serif">{overview.headline.emphasis}</span>
            {overview.headline.after}
          </h1>
          <p className="page-subtitle">{overview.subtitle}</p>
          <div className="inline-actions" style={{ marginTop: "1.35rem" }}>
            {overview.ctas.map((cta) => (
              <Link
                key={cta.label}
                href={cta.href}
                className={`btn btn-${cta.variant === "primary" ? "primary" : "outline"}`}
              >
                {cta.label}
              </Link>
            ))}
          </div>
        </div>

        {telemetry.enabled && featured ? (
          <div className="hero-telemetry" data-parallax="-0.06">
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.75rem",
                color: "var(--accent-cobalt)",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.06em"
              }}
            >
              {telemetry.title}
            </div>
            {showTechNotes ? (
              <div className="telemetry-row">
                <span style={{ color: "var(--ink-secondary)" }}>{telemetry.spaceLabel}</span>
                <code>{featured.space}</code>
              </div>
            ) : null}
            <div className="telemetry-row">
              <span style={{ color: "var(--ink-secondary)" }}>{telemetry.subjectLabel}</span>
              <strong>
                {featured.name} · {featured.age ?? "—"}
                {featured.sex ? featured.sex.charAt(0) : "—"}
              </strong>
            </div>
            <div className="telemetry-row">
              <span style={{ color: "var(--ink-secondary)" }}>{telemetry.allergyLabel}</span>
              {featuredAllergy ? (
                <Badge variant="danger">{featuredAllergy.name}</Badge>
              ) : (
                <span>{telemetry.noAllergy}</span>
              )}
            </div>
            <div className="telemetry-row">
              <span style={{ color: "var(--ink-secondary)" }}>{telemetry.lastLabLabel}</span>
              {featuredTest ? (
                <Badge variant="success">
                  {featuredTest.name} · {featuredTest.result}
                </Badge>
              ) : (
                <span>{telemetry.noLab}</span>
              )}
            </div>
          </div>
        ) : null}
      </section>

      <section className="grid-4" data-scroll="zoom-in">
        {overview.metrics.map((metric) => (
          <Card key={metric.label} hover>
            <div className="card-header">
              <span className="metric-lbl">{metric.label}</span>
              <span
                className="metric-val"
                style={
                  metric.tone === "danger"
                    ? { color: "var(--signal-danger)" }
                    : metric.tone === "warning"
                      ? { color: "var(--signal-warn)" }
                      : undefined
                }
              >
                {metricValue(metric.valueSource, metric.value)}
              </span>
            </div>
            <div className="card-body">
              <span className="card-desc">{metric.description}</span>
            </div>
          </Card>
        ))}
      </section>

      <Card scroll="zoom-out">
        <div className="card-header">
          <div className="card-header-row">
            <div>
              <h2 className="card-title">{overview.demoFlow.title}</h2>
              <p className="card-desc">{overview.demoFlow.subtitle}</p>
            </div>
            <Badge variant="primary">{overview.demoFlow.badge}</Badge>
          </div>
        </div>
        <div className="card-body">
          <div className="grid-4">
            {overview.demoFlow.steps.map((step) => {
              const href = step.hrefTemplate
                ? step.hrefTemplate.replace("{id}", featured?.id ?? "")
                : step.href ?? "/patients";
              return (
                <Card key={step.title} hover className="step-card">
                  <div className="card-header">
                    <Badge variant={step.badgeVariant as "primary" | "warning" | "danger"}>
                      {step.step}
                    </Badge>
                    <h3 className="card-title" style={{ fontSize: "1.125rem", marginTop: "0.25rem" }}>
                      {step.title}
                    </h3>
                  </div>
                  <div className="card-body">
                    <p className="card-desc">{step.body}</p>
                  </div>
                  <div className="card-footer">
                    <Link
                      href={href}
                      className={`btn btn-sm btn-${step.variant === "primary" ? "primary" : "outline"} btn-full`}
                    >
                      {step.label}
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </Card>

      <section className="grid-2" data-scroll="zoom-in">
        {[overview.comparison.today, overview.comparison.carethread].map((block) => (
          <Card key={block.title} hover>
            <div className="card-header">
              <h3 className="card-title">{block.title}</h3>
              <p className="card-desc">{block.description}</p>
            </div>
            <div className="card-body">
              {block.items.map((item) => {
                const variant =
                  "variant" in item
                    ? (item.variant as "success" | "danger" | "warning")
                    : "neutral";
                return (
                  <AlertBox key={item.title} variant={variant}>
                    <strong>{item.title}:</strong> {item.body}
                  </AlertBox>
                );
              })}
            </div>
          </Card>
        ))}
      </section>

      <AlertBox variant="neutral">{config.meta.disclaimer}</AlertBox>
    </>
  );
}
