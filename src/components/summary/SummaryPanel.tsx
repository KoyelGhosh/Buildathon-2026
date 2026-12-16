"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "react-toastify";
import type { AppConfig, MemoryCitation, SummaryResult } from "@/lib/config/types";
import { api } from "@/lib/api-client";
import { notifyError } from "@/lib/client/notify";
import { showTechNotes } from "@/lib/env";
import { AlertBox, Badge, Card, Terminal } from "@/components/ui/primitives";

type SummaryCopy = AppConfig["pages"]["summary"];
type CommonCopy = AppConfig["common"];

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? String(values[key]) : match
  );
}

export function SummaryPanel({
  patient,
  initial,
  copy,
  common,
  own = false
}: {
  patient: { id: string; name: string; age: number | null; space: string };
  initial: SummaryResult;
  copy: SummaryCopy;
  common: CommonCopy;
  own?: boolean;
}) {
  const [summary, setSummary] = useState(initial);
  const [cue, setCue] = useState(initial.cue);
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [answerSource, setAnswerSource] = useState(initial.source);
  const [citations, setCitations] = useState<MemoryCitation[]>([]);
  const [asking, setAsking] = useState(false);

  async function generate() {
    const reason = cue.trim();
    if (!reason) {
      toast.error(copy.cueLabel);
      return;
    }
    setLoading(true);
    try {
      const next = own
        ? await api.getOwnSummary(reason)
        : await api.getSummary(patient.id, reason);
      setSummary(next);
      toast.success(fill(common.toasts.briefingGenerated, { cue: reason }));
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setLoading(false);
    }
  }

  async function ask(value?: string) {
    const text = (value ?? question).trim();
    if (!text) {
      toast.error(copy.askPlaceholder);
      return;
    }
    setQuestion(text);
    setAsking(true);
    try {
      const result = own
        ? await api.askOwnMemory(text)
        : await api.askMemory(patient.id, text);
      setAnswer(result.answer);
      setAnswerSource(result.source);
      setCitations(result.citations ?? []);
      toast.success(
        showTechNotes ? common.toasts.memoryQueried : common.toasts.memoryQueriedPlain
      );
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="stack">
      <Card scroll="zoom-in">
        <div className="card-body">
          <div className="inline-actions" style={{ justifyContent: "space-between" }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="label">{copy.cueLabel}</label>
              <input
                className="input cue-input"
                value={cue}
                placeholder={copy.cuePlaceholder}
                onChange={(event) => setCue(event.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={generate}
              disabled={loading}
            >
              {copy.generateLabel}
            </button>
          </div>
          <span className="card-desc">{copy.latestVisitLabel}</span>
        </div>
      </Card>

      <section className="grid-2" data-scroll="zoom-in">
        {summary.alerts.length ? (
          summary.alerts.map((alert) => (
            <AlertBox
              key={`${alert.type}-${alert.message}`}
              variant={alert.severity}
              title={alert.title}
            >
              {alert.message}
            </AlertBox>
          ))
        ) : (
          <AlertBox variant="neutral" title={copy.alertsTitle}>
            {copy.noAlerts}
          </AlertBox>
        )}
      </section>

      <div className="grid-2" data-scroll="zoom-out">
        <Card hover>
          <div className="card-header">
            <div className="card-header-row">
              <h2 className="card-title">{copy.briefingTitle}</h2>
              <div className="inline-actions">
                <Badge variant="success">{summary.source}</Badge>
                <Badge>
                  {fill(copy.readTimeTemplate, { seconds: summary.readSeconds })}
                </Badge>
              </div>
            </div>
            <p className="card-desc">{copy.briefingDescription}</p>
          </div>
          <div className="card-body">
            <Terminal className="briefing-terminal">
              <div className="briefing-heading">
                {fill(copy.briefingCueTemplate, { cue: summary.cue })}
              </div>
              {summary.briefing.map((line) => (
                <div key={line.label} className="briefing-line">
                  • <strong>{line.label}:</strong> {line.text}
                </div>
              ))}
              {summary.memory?.provider === "geniffy" && summary.memory.text ? (
                <>
                  <div className="briefing-heading" style={{ marginTop: "0.75rem" }}>
                    {copy.memoryTitle}
                  </div>
                  <div style={{ whiteSpace: "pre-wrap" }}>{summary.memory.text}</div>
                </>
              ) : null}
              {summary.memory?.provider === "unavailable" ? (
                <div className="muted" style={{ marginTop: "0.75rem" }}>
                  {copy.memoryUnavailable}
                </div>
              ) : null}
            </Terminal>
            <div className="read-row">
              {showTechNotes ? (
                <span className="card-desc">
                  {copy.spaceLabel}: <code>{patient.space}</code>
                </span>
              ) : null}
              {own ? null : (
                <Link
                  href={`/patients/${patient.id}`}
                  className="btn btn-sm btn-outline"
                >
                  {copy.profileLinkLabel}
                </Link>
              )}
            </div>
            <span className="card-desc" style={{ color: "var(--signal-warn)" }}>
              {copy.disclaimer}
            </span>
          </div>
        </Card>

        <Card hover>
          <div className="card-header">
            <h2 className="card-title">{copy.askTitle}</h2>
            <p className="card-desc">{copy.askDescription}</p>
          </div>
          <div className="card-body">
            <div className="ask-row">
              <input
                className="input"
                value={question}
                placeholder={copy.askPlaceholder}
                onChange={(event) => setQuestion(event.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => ask()}
                disabled={asking}
              >
                {copy.askButton}
              </button>
            </div>
            <div className="quick-asks">
              {copy.quickQuestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => ask(item)}
                  disabled={asking}
                >
                  {item}
                </button>
              ))}
            </div>
            <Terminal className="briefing-terminal">
              <div className="muted" style={{ marginBottom: "0.25rem" }}>
                {answerSource}
              </div>
              <div>{answer || copy.askEmpty}</div>
              {citations.length ? (
                <div style={{ marginTop: "0.75rem" }}>
                  <div className="muted">{copy.citationsTitle}</div>
                  {citations.map((citation, index) => (
                    <div key={`${citation.text}-${index}`} className="briefing-line">
                      • {citation.text}
                    </div>
                  ))}
                </div>
              ) : null}
            </Terminal>
          </div>
        </Card>
      </div>
    </div>
  );
}
