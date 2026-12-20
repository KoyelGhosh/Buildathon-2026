import Link from "next/link";
import { getConfig } from "@/lib/config/load";
import { getPatients } from "@/lib/repositories/patients";
import { AlertBox, Badge, Card } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const config = getConfig();
  const overview = config.pages.overview;
  const patients = await getPatients();

  function metricValue(source: string, value: string): string {
    if (source === "patientCount") return String(patients.length).padStart(2, "0");
    if (source === "repeatWindow") return `${config.alerts.repeatTestWindowDays}d`;
    return value;
  }

  return (
    <>
      <section className="hero-stage">
        <div className="hero-content">
          <div className="badge-row hero-badges">
            {overview.badges.map((badge) => (
              <Badge key={badge.label} variant={badge.variant as "primary" | "success"}>
                {badge.label}
              </Badge>
            ))}
          </div>
          <p className="bengali-headline" lang="bn">
            {overview.bengaliHeadline}
          </p>
          <h1 className="hero-headline">
            {overview.headline.before}
            <span className="editorial-serif">{overview.headline.emphasis}</span>
            {overview.headline.after}
          </h1>
          <p className="hero-subtitle">{overview.subtitle}</p>
          <div className="inline-actions hero-actions">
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
          <a className="hero-scroll-cue" href="#story">
            <span>{overview.scrollCue}</span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M8 2.5v10M3.75 8.25 8 12.5l4.25-4.25"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>
        </div>
      </section>

      <section className="metrics-band-section" aria-labelledby="metrics-title">
        <div className="section-heading" data-scroll="fade-up">
          <div className="section-kicker-row">
            <span className="section-kicker">{overview.metrics.kicker}</span>
            <span className="bengali-label" lang="bn">
              {overview.metrics.bengaliLabel}
            </span>
          </div>
          <h2 id="metrics-title" className="section-title">
            {overview.metrics.title}
          </h2>
        </div>
        <div className="metrics-band">
          {overview.metrics.items.map((metric) => (
            <Card key={metric.label} hover scroll="fade-up" className="metric-card">
              <div className="card-body">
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
                <span className="metric-lbl">{metric.label}</span>
                <span className="card-desc">{metric.description}</span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="story-intro" id="story">
        <div className="section-kicker-row" data-scroll="fade-up">
          <span className="section-kicker">{overview.story.kicker}</span>
          <span className="bengali-label" lang="bn">
            {overview.story.bengaliLabel}
          </span>
        </div>
        <h2 className="section-title story-intro-title" data-scroll="fade-up">
          {overview.story.title}
        </h2>
        <p className="story-intro-desc" data-scroll="fade-up">
          {overview.story.description}
        </p>
      </section>

      {overview.story.sections.map((section, index) => (
        <section
          key={section.id}
          id={section.id}
          className={`story-section ${index % 2 === 1 ? "story-section--reverse" : ""}`}
        >
          <div
            className="story-orb"
            data-parallax={index % 2 === 0 ? "0.04" : "0.06"}
            aria-hidden="true"
          />
          <div className="story-copy">
            <div className="story-meta" data-scroll="fade-up">
              <span className="story-index" aria-hidden="true">
                {section.index}
              </span>
              <div className="section-kicker-row">
                <span className="section-kicker">{section.kicker}</span>
                <span className="bengali-label" lang="bn">
                  {section.bengaliLabel}
                </span>
              </div>
            </div>
            <h2 className="story-title" data-scroll="fade-up">
              {section.title}
            </h2>
            <p className="story-body" data-scroll="fade-up">
              {section.body}
            </p>
            <ul className="story-points">
              {section.points.map((point) => (
                <li key={point} data-scroll="fade-up">
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div
            className="story-visual"
            data-parallax={index % 2 === 0 ? "0.025" : "-0.025"}
          >
            {section.preview.length ? (
              <div className="story-preview" data-scroll="fade-up">
                <span className="story-preview-label">{section.previewTitle}</span>
                {section.preview.map((line, lineIndex) => (
                  <div key={line} className="story-preview-line">
                    <span>{String(lineIndex + 1).padStart(2, "0")}</span>
                    <p>{line}</p>
                  </div>
                ))}
              </div>
            ) : null}
            <div className="story-cards">
              {section.cards.map((card) => (
                <article
                  key={card.title}
                  className={`story-card story-card-${card.tone}`}
                  data-scroll="fade-up"
                >
                  <span className="story-card-label">{card.label}</span>
                  <h3>{card.title}</h3>
                  <p>{card.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      ))}

      <section className="story-comparison">
        <div className="section-heading section-heading-center" data-scroll="fade-up">
          <div className="section-kicker-row">
            <span className="section-kicker">{overview.story.comparison.kicker}</span>
            <span className="bengali-label" lang="bn">
              {overview.story.comparison.bengaliLabel}
            </span>
          </div>
          <h2 className="section-title">{overview.story.comparison.title}</h2>
        </div>
        <div className="grid-2 comparison-grid">
          {[overview.comparison.today, overview.comparison.mycuresync].map((block) => (
            <Card key={block.title} hover scroll="fade-up" className="comparison-card">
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
        </div>
      </section>

      <div className="overview-disclaimer" data-scroll="fade-up">
        <AlertBox variant="neutral">{config.meta.disclaimer}</AlertBox>
      </div>
    </>
  );
}
