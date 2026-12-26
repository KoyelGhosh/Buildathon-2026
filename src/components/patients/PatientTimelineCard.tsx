import type { AppConfig, PatientRecordSet } from "@/lib/config/types";
import { Card, EmptyState } from "@/components/ui/primitives";

type TimelineCopy = AppConfig["common"]["timeline"];

type TimelineEntry = {
  key: string;
  date: string;
  kind: string;
  title: string;
  detail: string;
};

type TrendPoint = { date: string; value: number };

function extractNumber(result: string): number | null {
  const match = result.trim().match(/^(-?\d+(?:\.\d+)?)/);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b(haemoglobin|hemoglobin|hb)\b/g, "hb")
    .replace(/\b(wbc|white blood cells?)\b/g, "wbc")
    .replace(/\b(platelets?|plt)\b/g, "platelets")
    .trim();
}

export function PatientTimelineCard({
  records,
  hospitalNames,
  copy
}: {
  records: PatientRecordSet;
  hospitalNames: Record<string, string>;
  copy: TimelineCopy;
}) {
  const entries: TimelineEntry[] = [
    ...records.visits.map((visit) => ({
      key: `visit-${visit.id}`,
      date: visit.date,
      kind: copy.visitLabel,
      title: visit.reason || visit.diagnosis || copy.visitLabel,
      detail: [
        hospitalNames[visit.hospitalId] ?? visit.hospitalId,
        visit.diagnosis
      ]
        .filter(Boolean)
        .join(" · ")
    })),
    ...records.tests.map((test) => ({
      key: `test-${test.id}`,
      date: test.date,
      kind: test.status === "completed" ? copy.testLabel : copy.testOrderedLabel,
      title: test.name,
      detail: [
        hospitalNames[test.hospitalId] ?? test.hospitalId,
        test.result
      ]
        .filter(Boolean)
        .join(" · ")
    }))
  ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const grouped = new Map<string, { label: string; points: TrendPoint[] }>();
  for (const test of records.tests) {
    const value = extractNumber(test.result);
    if (value === null) continue;
    const key = normalizeName(test.name);
    const bucket = grouped.get(key) ?? { label: test.name, points: [] };
    bucket.points.push({ date: test.date, value });
    grouped.set(key, bucket);
  }
  const trends = [...grouped.values()]
    .filter((group) => group.points.length >= 2)
    .map((group) => ({
      ...group,
      points: group.points.sort((a, b) => (a.date < b.date ? -1 : 1))
    }));

  return (
    <Card hover>
      <div className="card-header">
        <h2 className="card-title">{copy.timelineTitle}</h2>
        <p className="card-desc">{copy.timelineDescription}</p>
      </div>
      <div className="card-body">
        {entries.length === 0 ? (
          <EmptyState>{copy.timelineEmpty}</EmptyState>
        ) : (
          <ol className="patient-timeline">
            {entries.map((entry) => (
              <li key={entry.key} className="timeline-item">
                <span className="timeline-date">{entry.date}</span>
                <div className="timeline-body">
                  <span className="timeline-kind">{entry.kind}</span>
                  <span className="timeline-title">{entry.title}</span>
                  {entry.detail ? (
                    <span className="timeline-detail">{entry.detail}</span>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className="trend-section">
          <h3 className="card-title">{copy.trendsTitle}</h3>
          <p className="card-desc">{copy.trendsDescription}</p>
          {trends.length === 0 ? (
            <p className="muted">{copy.trendsEmpty}</p>
          ) : (
            <div className="trend-grid">
              {trends.map((trend) => (
                <div key={trend.label} className="trend-card">
                  <div className="trend-head">
                    <strong>{trend.label}</strong>
                    <span className="muted">
                      {copy.latestLabel}: {trend.points[trend.points.length - 1].value}
                    </span>
                  </div>
                  <ul className="trend-points">
                    {trend.points.map((point) => (
                      <li key={`${trend.label}-${point.date}`}>
                        <span>{point.date}</span>
                        <span>{point.value}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
