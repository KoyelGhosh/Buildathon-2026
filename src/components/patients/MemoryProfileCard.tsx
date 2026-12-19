import type {
  AppConfig,
  MemoryProfile,
  MemoryProfileItem
} from "@/lib/config/types";
import { AlertBox, Badge, Card, EmptyState } from "@/components/ui/primitives";

type ProfileCopy = AppConfig["common"]["memoryProfile"];
type TopicId = keyof ProfileCopy["topics"];

const TOPIC_ORDER: TopicId[] = [
  "allergy",
  "condition",
  "medicine",
  "test",
  "visit",
  "note"
];

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

function classifyTopic(text: string): TopicId {
  if (/\ballerg/i.test(text)) return "allergy";
  if (
    /\b(test|tests|result|results|scan|x-ray|ecg|ekg|mri|ultrasound|cbc|hba1c|creatinine|haemogram|hemogram|biopsy|culture)\b/i.test(
      text
    )
  ) {
    return "test";
  }
  if (
    /\b(prescribed|prescription|taking|takes|stopped|active|medicine|medication|tablet|capsule|injection|dose)\b/i.test(
      text
    )
  ) {
    return "medicine";
  }
  if (
    /\b(diagnos|diabetes|hypertension|asthma|migraine|gastritis|fracture|anaemia|anemia|hypothyroid|atrial|disease|disorder|condition|fever|cough|pain|nausea|headache|sugar|glucose|blood pressure)\b/i.test(
      text
    )
  ) {
    return "condition";
  }
  if (/\b(visit|visited|admitted|discharged|appointment|consultation)\b/i.test(text)) {
    return "visit";
  }
  return "note";
}

function stripSubject(text: string, subject?: string): string {
  if (!subject?.trim()) return text;
  const escaped = subject.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const stripped = text
    .replace(new RegExp(`^${escaped}(?:['’]s)?\\s+`, "i"), "")
    .replace(/^was prescribed\s+/i, "Prescribed ")
    .replace(/^was diagnosed with\s+/i, "Diagnosed with ")
    .replace(/^was started on\s+/i, "Started ")
    .trim();
  return stripped ? stripped.charAt(0).toUpperCase() + stripped.slice(1) : text;
}

function groupItems(items: MemoryProfileItem[]) {
  const buckets = new Map<TopicId, MemoryProfileItem[]>();
  for (const item of items) {
    const topic = classifyTopic(item.text);
    const bucket = buckets.get(topic) ?? [];
    bucket.push(item);
    buckets.set(topic, bucket);
  }
  return TOPIC_ORDER.flatMap((topic) => {
    const bucket = buckets.get(topic);
    return bucket ? [{ topic, items: bucket }] : [];
  });
}

function TopicCard({
  topic,
  items,
  copy,
  subject
}: {
  topic: TopicId;
  items: MemoryProfileItem[];
  copy: ProfileCopy;
  subject?: string;
}) {
  return (
    <section className="profile-topic-card">
      <div className="profile-topic-head">
        <h4>{copy.topics[topic]}</h4>
        <span className="profile-count">{items.length}</span>
      </div>
      <ul className="profile-items">
        {items.map((item, index) => (
          <li key={`${item.text}-${index}`} className="profile-item">
            <p className="profile-item-text">{stripSubject(item.text, subject)}</p>
            {item.since || item.clash ? (
              <div className="profile-item-meta">
                {item.since ? (
                  <span>{fill(copy.sinceTemplate, { date: item.since })}</span>
                ) : null}
                {item.clash ? (
                  <Badge variant="warning">{copy.clashBadge}</Badge>
                ) : null}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProfileSection({
  title,
  items,
  copy,
  subject
}: {
  title: string;
  items: MemoryProfileItem[];
  copy: ProfileCopy;
  subject?: string;
}) {
  if (!items.length) return null;
  const groups = groupItems(items);
  return (
    <section className="profile-section">
      <div className="profile-section-head">
        <h3>{title}</h3>
        <span className="profile-count">{items.length}</span>
      </div>
      <div className="profile-topic-grid">
        {groups.map((group) => (
          <TopicCard
            key={group.topic}
            topic={group.topic}
            items={group.items}
            copy={copy}
            subject={subject}
          />
        ))}
      </div>
    </section>
  );
}

export function MemoryProfileCard({
  profile,
  copy,
  status,
  subject
}: {
  profile: MemoryProfile;
  copy: ProfileCopy;
  status: AppConfig["common"]["status"];
  subject?: string;
}) {
  const empty =
    profile.provider !== "unavailable" &&
    !profile.lasting.length &&
    !profile.current.length &&
    !profile.clashes.length;
  const sourceLabel =
    profile.provider === "geniffy"
      ? status.geniffyMemory
      : profile.provider === "demo"
        ? status.demoMemory
        : status.memoryUnavailable;

  return (
    <Card hover>
      <div className="card-header">
        <div className="card-header-row">
          <h2 className="card-title">{copy.title}</h2>
          <Badge variant={profile.provider === "geniffy" ? "success" : "default"}>
            {sourceLabel}
          </Badge>
        </div>
        <p className="card-desc">{copy.description}</p>
      </div>
      <div className="card-body">
        {profile.provider === "unavailable" ? (
          <AlertBox variant="neutral">{copy.unavailable}</AlertBox>
        ) : empty ? (
          <EmptyState>{copy.empty}</EmptyState>
        ) : (
          <div className="profile-board">
            {profile.clashes.length ? (
              <AlertBox variant="warning" title={copy.clashTitle}>
                <div>{copy.clashDescription}</div>
                <ul className="profile-clash-list">
                  {profile.clashes.map((item, index) => (
                    <li key={`${item.text}-${index}`}>
                      {stripSubject(item.text, subject)}
                    </li>
                  ))}
                </ul>
              </AlertBox>
            ) : null}
            <ProfileSection
              title={copy.lastingTitle}
              items={profile.lasting}
              copy={copy}
              subject={subject}
            />
            <ProfileSection
              title={copy.currentTitle}
              items={profile.current}
              copy={copy}
              subject={subject}
            />
          </div>
        )}
      </div>
    </Card>
  );
}
