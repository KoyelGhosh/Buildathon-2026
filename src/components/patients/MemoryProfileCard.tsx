import type {
  AppConfig,
  MemoryProfile,
  MemoryProfileItem
} from "@/lib/config/types";
import { AlertBox, Badge, Card, EmptyState } from "@/components/ui/primitives";

type ProfileCopy = AppConfig["common"]["memoryProfile"];

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? values[key] : match
  );
}

function ProfileList({
  title,
  items,
  copy
}: {
  title: string;
  items: MemoryProfileItem[];
  copy: ProfileCopy;
}) {
  if (!items.length) return null;
  return (
    <div className="stack-sm">
      <span className="label">{title}</span>
      {items.map((item) => (
        <div key={item.text} style={{ fontSize: "0.9rem" }}>
          • {item.text}
          {item.since ? (
            <span className="card-desc">
              {" "}
              · {fill(copy.sinceTemplate, { date: item.since })}
            </span>
          ) : null}
          {item.clash ? (
            <>
              {" "}
              <Badge variant="warning">{copy.clashBadge}</Badge>
            </>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function MemoryProfileCard({
  profile,
  copy,
  status
}: {
  profile: MemoryProfile;
  copy: ProfileCopy;
  status: AppConfig["common"]["status"];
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
      <div className="card-body stack">
        {profile.provider === "unavailable" ? (
          <AlertBox variant="neutral">{copy.unavailable}</AlertBox>
        ) : empty ? (
          <EmptyState>{copy.empty}</EmptyState>
        ) : (
          <>
            {profile.clashes.length ? (
              <AlertBox variant="warning" title={copy.clashTitle}>
                <div>{copy.clashDescription}</div>
                {profile.clashes.map((item) => (
                  <div key={item.text} style={{ fontSize: "0.9rem" }}>
                    • {item.text}
                  </div>
                ))}
              </AlertBox>
            ) : null}
            <ProfileList title={copy.lastingTitle} items={profile.lasting} copy={copy} />
            <ProfileList title={copy.currentTitle} items={profile.current} copy={copy} />
          </>
        )}
      </div>
    </Card>
  );
}
