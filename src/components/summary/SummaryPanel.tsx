"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "react-toastify";
import type {
  AppConfig,
  MemoryBriefing,
  MemoryBriefingPart,
  MemoryCitation,
  MemoryFact,
  MemoryState,
  SummaryResult
} from "@/lib/config/types";
import { api } from "@/lib/api-client";
import {
  startDictationSession,
  type DictationSession,
  type DictationLang
} from "@/lib/client/dictation";
import { errorMessage, notifyError } from "@/lib/client/notify";
import { showTechNotes } from "@/lib/env";
import { AlertBox, Badge, Card, Terminal } from "@/components/ui/primitives";

type SummaryCopy = AppConfig["pages"]["summary"];
type CommonCopy = AppConfig["common"];

type AskExchange = {
  id: number;
  question: string;
  answer: string;
  source: string;
  citations: MemoryCitation[];
  why: string | null;
  clash: boolean;
  related: MemoryBriefingPart[];
};

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? String(values[key]) : match
  );
}

function formatDate(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : "";
}

function MemoryPartCard({ part }: { part: MemoryBriefingPart }) {
  return (
    <article className="memory-card">
      {part.title ? <h4>{part.title}</h4> : null}
      <p>{part.text}</p>
      {part.meta ? <span className="memory-meta">{part.meta}</span> : null}
    </article>
  );
}

function MemorySection({
  title,
  count,
  children
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section className="memory-section">
      <div className="memory-section-head">
        <h3>{title}</h3>
        <span className="memory-count">{count}</span>
      </div>
      {children}
    </section>
  );
}

function MemoryDashboard({
  memory,
  copy,
  onIntentionUpdate,
  busyIntentionId
}: {
  memory: MemoryBriefing;
  copy: SummaryCopy;
  onIntentionUpdate?: (id: number, status: "done" | "dropped") => void;
  busyIntentionId?: number | null;
}) {
  const state: MemoryState | null = memory.now;
  const nextSteps = state?.nextSteps ?? [];
  const hasStructured =
    Boolean(state) ||
    Boolean(memory.last) ||
    memory.facts.length > 0 ||
    memory.episodes.length > 0 ||
    memory.lessons.length > 0 ||
    memory.intentions.length > 0;

  return (
    <div className="memory-board">
      {state ? (
        <section className="memory-status-card">
          <span className="memory-kicker">{copy.memoryStatusLabel}</span>
          <p className="memory-status-text">
            {state.status ?? state.focus ?? state.goal ?? copy.memoryEmpty}
          </p>
          <div className="memory-meta-row">
            {state.focus && state.status ? (
              <span>
                <strong>{copy.memoryFocusLabel}:</strong> {state.focus}
              </span>
            ) : null}
            {state.goal ? (
              <span>
                <strong>{copy.memoryGoalLabel}:</strong> {state.goal}
              </span>
            ) : null}
            {state.updatedAt ? (
              <span>
                {fill(copy.memoryUpdatedTemplate, {
                  date: formatDate(state.updatedAt)
                })}
              </span>
            ) : null}
          </div>
        </section>
      ) : null}

      {nextSteps.length || memory.last ? (
        <div className="memory-grid">
          {nextSteps.length ? (
            <section className="memory-card memory-next-card">
              <div className="memory-card-head">
                <h3>{copy.memoryNextLabel}</h3>
                <span className="memory-count">{nextSteps.length}</span>
              </div>
              <ol className="memory-steps">
                {nextSteps.map((step, index) => (
                  <li key={`${step}-${index}`}>{step}</li>
                ))}
              </ol>
            </section>
          ) : null}
          {memory.last ? (
            <section className="memory-card memory-last-card">
              <h3>{copy.memoryLastLabel}</h3>
              {memory.last.title ? <h4>{memory.last.title}</h4> : null}
              <p>{memory.last.text}</p>
              {memory.last.meta ? (
                <span className="memory-meta">{memory.last.meta}</span>
              ) : null}
            </section>
          ) : null}
        </div>
      ) : null}

      {memory.episodes.length ? (
        <MemorySection title={copy.memoryEarlierLabel} count={memory.episodes.length}>
          <div className="memory-cards">
            {memory.episodes.map((part, index) => (
              <MemoryPartCard key={`${part.text}-${index}`} part={part} />
            ))}
          </div>
        </MemorySection>
      ) : null}

      {memory.lessons.length ? (
        <MemorySection title={copy.memoryLessonsTitle} count={memory.lessons.length}>
          <div className="memory-cards">
            {memory.lessons.map((part, index) => (
              <MemoryPartCard key={`${part.text}-${index}`} part={part} />
            ))}
          </div>
        </MemorySection>
      ) : null}

      {memory.intentions.length ? (
        <MemorySection title={copy.memoryIntentionsTitle} count={memory.intentions.length}>
          <div className="memory-cards">
            {memory.intentions.map((part, index) => (
              <article key={`${part.text}-${index}`} className="memory-card">
                <p>{part.text}</p>
                {part.meta ? <span className="memory-meta">{part.meta}</span> : null}
                {part.id && onIntentionUpdate ? (
                  <div className="inline-actions">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      disabled={busyIntentionId === part.id}
                      onClick={() => onIntentionUpdate(part.id as number, "done")}
                    >
                      {busyIntentionId === part.id
                        ? copy.intentionSavingLabel
                        : copy.intentionDoneLabel}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline"
                      disabled={busyIntentionId === part.id}
                      onClick={() => onIntentionUpdate(part.id as number, "dropped")}
                    >
                      {copy.intentionDropLabel}
                    </button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </MemorySection>
      ) : null}

      {memory.facts.length ? (
        <details className="memory-details">
          <summary>
            <span>{copy.memoryFactsLabel}</span>
            <span className="memory-count">{memory.facts.length}</span>
          </summary>
          <ul className="memory-fact-list">
            {memory.facts.map((fact: MemoryFact, index) => (
              <li key={`${fact.text}-${index}`}>
                {fact.date ? <span className="memory-fact-date">{fact.date}</span> : null}
                <span>{fact.text}</span>
                {fact.kind ? <span className="memory-tag">{fact.kind}</span> : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {!hasStructured && memory.text ? (
        <details className="memory-details">
          <summary>{copy.memoryFullNoteLabel}</summary>
          <pre className="memory-raw">{memory.text}</pre>
        </details>
      ) : null}
    </div>
  );
}

export function SummaryPanel({
  patient,
  initial,
  copy,
  common,
  features,
  own = false
}: {
  patient: { id: string; name: string; age: number | null; space: string };
  initial: SummaryResult;
  copy: SummaryCopy;
  common: CommonCopy;
  features: AppConfig["features"];
  own?: boolean;
}) {
  const [summary, setSummary] = useState(initial);
  const [cue, setCue] = useState(initial.cue);
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [answerSource, setAnswerSource] = useState(initial.source);
  const [citations, setCitations] = useState<MemoryCitation[]>([]);
  const [answerWhy, setAnswerWhy] = useState<string | null>(null);
  const [answerClash, setAnswerClash] = useState(false);
  const [answerInterpretation, setAnswerInterpretation] = useState<string | null>(null);
  const [answerSuggestions, setAnswerSuggestions] = useState<string[]>([]);
  const [answerRelated, setAnswerRelated] = useState<MemoryBriefingPart[]>([]);
  const [asking, setAsking] = useState(false);
  const [askStage, setAskStage] = useState(0);
  const [dictLang, setDictLang] = useState<DictationLang>("en-IN");
  const [listening, setListening] = useState(false);
  const [speechState, setSpeechState] = useState<"idle" | "speaking" | "paused">("idle");
  const dictationRef = useRef<DictationSession | null>(null);
  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [thread, setThread] = useState<AskExchange[]>([]);
  const [currentExchangeId, setCurrentExchangeId] = useState<number | null>(null);
  const [busyIntentionId, setBusyIntentionId] = useState<number | null>(null);
  const exchangeIdRef = useRef(0);

  function stopDictation() {
    dictationRef.current?.stop();
    dictationRef.current = null;
    setListening(false);
  }

  function stopSpeech() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    speechUtteranceRef.current = null;
    setSpeechState("idle");
  }

  useEffect(
    () => () => {
      stopDictation();
      stopSpeech();
    },
    []
  );

  useEffect(() => {
    if (!asking) {
      setAskStage(0);
      return;
    }
    const second = window.setTimeout(() => setAskStage(1), 800);
    const third = window.setTimeout(() => setAskStage(2), 1900);
    return () => {
      window.clearTimeout(second);
      window.clearTimeout(third);
    };
  }, [asking]);

  async function generate() {
    stopSpeech();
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
      setAnswer("");
      setAnswerSource(next.source);
      setCitations([]);
      setAnswerWhy(null);
      setAnswerClash(false);
      setAnswerInterpretation(null);
      setAnswerSuggestions([]);
      setAnswerRelated([]);
      setThread([]);
      setCurrentExchangeId(null);
      toast.success(fill(common.toasts.briefingGenerated, { cue: reason }));
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setLoading(false);
    }
  }

  async function ask(value?: string) {
    stopDictation();
    stopSpeech();
    const text = (value ?? question).trim();
    if (!text) {
      toast.error(copy.askPlaceholder);
      return;
    }
    setQuestion(text);
    setAsking(true);
    setAnswerWhy(null);
    setAnswerClash(false);
    setAnswerInterpretation(null);
    setAnswerSuggestions([]);
    setAnswerRelated([]);
    try {
      const result = own
        ? await api.askOwnMemory(text)
        : await api.askMemory(patient.id, text);
      setAnswer(result.answer);
      setAnswerSource(result.source);
      setCitations(result.citations ?? []);
      setAnswerWhy(result.why ?? null);
      setAnswerClash(Boolean(result.clash));
      setAnswerInterpretation(result.interpretation ?? null);
      setAnswerSuggestions(result.suggestions ?? []);
      setAnswerRelated(result.related ?? []);
      const id = ++exchangeIdRef.current;
      setCurrentExchangeId(id);
      setThread((previous) => [
        ...previous,
        {
          id,
          question: text,
          answer: result.answer,
          source: result.source,
          citations: result.citations ?? [],
          why: result.why ?? null,
          clash: Boolean(result.clash),
          related: result.related ?? []
        }
      ]);
      toast.success(
        showTechNotes ? common.toasts.memoryQueried : common.toasts.memoryQueriedPlain
      );
    } catch (error) {
      const message = errorMessage(error, common.errors);
      setAnswer(message);
      setAnswerSource(copy.askErrorSource);
      setCitations([]);
      setAnswerRelated([]);
      toast.error(message);
    } finally {
      setAsking(false);
    }
  }

  const suggestions = answerSuggestions.length
    ? answerSuggestions
    : summary.suggestedQuestions?.length
      ? summary.suggestedQuestions
      : copy.quickQuestions;
  const whyText = answerWhy
    ? (copy.memoryWhy as Record<string, string>)[answerWhy] ?? null
    : null;
  const priorExchanges = thread.filter((item) => item.id !== currentExchangeId);

  async function markIntentionDone(id: number, status: "done" | "dropped") {
    setBusyIntentionId(id);
    try {
      if (own) await api.markOwnIntention(id, status);
      else await api.markIntention(patient.id, id, status);
      toast.success(
        status === "done" ? copy.intentionDoneToast : copy.intentionDropToast
      );
      const reason = summary.cue || cue.trim();
      const next = own
        ? await api.getOwnSummary(reason)
        : await api.getSummary(patient.id, reason);
      setSummary(next);
    } catch (error) {
      notifyError(error, common.errors);
    } finally {
      setBusyIntentionId(null);
    }
  }

  function toggleSpeech() {
    if (!answer.trim()) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.info(common.voice.unsupported);
      return;
    }
    const synth = window.speechSynthesis;
    if (speechState === "speaking") {
      synth.pause();
      setSpeechState("paused");
      return;
    }
    if (speechState === "paused") {
      synth.resume();
      setSpeechState("speaking");
      return;
    }
    const parts: string[] = [answer.trim()];
    if (whyText) parts.push(whyText);
    if (answerClash) parts.push(copy.memoryClash);
    if (citations.length) {
      parts.push(`${copy.citationsTitle}.`);
      for (const citation of citations) {
        const meta = [citation.title, citation.date, citation.kind]
          .filter(Boolean)
          .join(", ");
        parts.push([meta, citation.text].filter(Boolean).join(". "));
      }
    }
    if (answerRelated.length) {
      parts.push(`${copy.relatedTitle}.`);
      for (const item of answerRelated) {
        parts.push([item.text, item.meta].filter(Boolean).join(". "));
      }
    }
    const speechText = parts.filter((part) => part && part.trim()).join("\n\n");
    if (!speechText) return;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = dictLang;
    utterance.onend = () => {
      if (speechUtteranceRef.current === utterance) {
        speechUtteranceRef.current = null;
        setSpeechState("idle");
      }
    };
    utterance.onerror = utterance.onend;
    speechUtteranceRef.current = utterance;
    synth.speak(utterance);
    setSpeechState("speaking");
  }

  function toggleDictation() {
    if (listening) {
      stopDictation();
      return;
    }
    if (!features.voiceDictation) {
      toast.info(common.voice.unsupported);
      return;
    }
    const session = startDictationSession(
      dictLang,
      (text) => setQuestion(text),
      () => {
        dictationRef.current = null;
        setListening(false);
      }
    );
    if (session === "unsupported") {
      toast.info(common.voice.unsupported);
      return;
    }
    dictationRef.current = session;
    setListening(true);
    toast.info(dictLang === "en-IN" ? common.voice.promptEn : common.voice.promptBn);
  }

  return (
    <div className="stack">
      <Card scroll="zoom-in" className="summary-cue-card">
        <div className="card-body">
          <div className="inline-actions summary-cue-row" style={{ justifyContent: "space-between" }}>
            <div className="form-group summary-cue-field">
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
            <div className="briefing-cue">
              {fill(copy.briefingCueTemplate, { cue: summary.cue })}
            </div>
            <div className="briefing-grid">
              {summary.briefing.map((line) => (
                <div key={line.label} className="briefing-fact">
                  <span className="briefing-fact-label">{line.label}</span>
                  <p>{line.text}</p>
                </div>
              ))}
            </div>
            {summary.memory?.provider === "geniffy" ? (
              <section className="memory-panel">
                <div className="memory-panel-head">
                  <h3>{copy.memoryTitle}</h3>
                  {summary.memory.updating ? (
                    <span className="memory-freshness">{copy.memoryLearning}</span>
                  ) : summary.memory.updatedAt ? (
                    <span className="memory-freshness">
                      {fill(copy.memoryUpdatedTemplate, {
                        date: formatDate(summary.memory.updatedAt)
                      })}
                    </span>
                  ) : null}
                </div>
                <MemoryDashboard
                  memory={summary.memory}
                  copy={copy}
                  onIntentionUpdate={markIntentionDone}
                  busyIntentionId={busyIntentionId}
                />
              </section>
            ) : null}
            {summary.memory?.provider === "unavailable" ? (
              <div className="muted" style={{ marginTop: "0.75rem" }}>
                {copy.memoryUnavailable}
              </div>
            ) : null}
            <div className="read-row">
              <button
                type="button"
                className="btn btn-sm btn-outline no-print"
                onClick={() => window.print()}
              >
                {copy.printLabel}
              </button>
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

        <Card hover className="summary-ask-card">
          <div className="card-header">
            <h2 className="card-title">{copy.askTitle}</h2>
            <p className="card-desc">{copy.askDescription}</p>
          </div>
          <div className="card-body">
            <form
              className="ask-row"
              onSubmit={(event) => {
                event.preventDefault();
                void ask();
              }}
            >
              <input
                className="input"
                name="question"
                value={question}
                placeholder={copy.askPlaceholder}
                aria-label={copy.askTitle}
                autoComplete="off"
                onChange={(event) => setQuestion(event.target.value)}
              />
              <button
                type="button"
                className={`btn btn-secondary ask-mic${listening ? " is-listening" : ""}`}
                aria-pressed={listening}
                aria-label={listening ? copy.micStopLabel : copy.micStartLabel}
                title={listening ? copy.micStopLabel : copy.micStartLabel}
                onClick={toggleDictation}
                disabled={asking}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="9" y="2" width="6" height="11" rx="3" />
                  <path d="M5 10a7 7 0 0 0 14 0" />
                  <path d="M12 17v4" />
                  <path d="M8 21h8" />
                </svg>
              </button>
              <button type="submit" className="btn btn-primary" disabled={asking}>
                {asking ? copy.askWorkingButton : copy.askButton}
              </button>
            </form>
            <div className="inline-actions">
              <span className="card-desc">{common.voice.langLabel}</span>
              <div className="inline-actions" role="group" aria-label={common.voice.langLabel}>
                {(["en-IN", "bn-IN"] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    className={`btn btn-sm ${dictLang === lang ? "btn-primary" : "btn-outline"}`}
                    aria-pressed={dictLang === lang}
                    onClick={() => setDictLang(lang)}
                  >
                    {lang === "en-IN" ? common.voice.enLabel : common.voice.bnLabel}
                  </button>
                ))}
              </div>
            </div>
            <div
              className={`speech-bar is-${speechState}${!answer.trim() || asking ? " is-disabled" : ""}`}
              role="group"
              aria-label={copy.speakLabel}
            >
                <button
                  type="button"
                  className="speech-btn speech-main"
                  onClick={toggleSpeech}
                  disabled={!answer.trim() || asking}
                  aria-label={
                    speechState === "speaking"
                      ? copy.speakPauseLabel
                      : speechState === "paused"
                        ? copy.speakResumeLabel
                        : copy.speakLabel
                  }
                  title={
                    speechState === "speaking"
                      ? copy.speakPauseLabel
                      : speechState === "paused"
                        ? copy.speakResumeLabel
                        : copy.speakLabel
                  }
                >
                  {speechState === "speaking" ? (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <rect x="6" y="4" width="4" height="16" rx="1" />
                      <rect x="14" y="4" width="4" height="16" rx="1" />
                    </svg>
                  ) : (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M7 4.5v15l13-7.5-13-7.5z" />
                    </svg>
                  )}
                </button>
                {speechState !== "idle" ? (
                  <button
                    type="button"
                    className="speech-btn"
                    onClick={stopSpeech}
                    aria-label={copy.speakStopLabel}
                    title={copy.speakStopLabel}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <rect x="5" y="5" width="14" height="14" rx="2" />
                    </svg>
                  </button>
                ) : null}
                <span className="speech-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </span>
                <span className="speech-label">
                  {speechState === "speaking"
                    ? copy.speakingLabel
                    : speechState === "paused"
                      ? copy.speechPausedLabel
                      : copy.speakLabel}
                </span>
              </div>
            {answerInterpretation ? (
              <div className="ask-interpretation">
                <strong>{copy.interpretationLabel}:</strong> {answerInterpretation}
              </div>
            ) : null}
            <div className="quick-asks">
              <span className="card-desc suggestions-label">{copy.suggestionsLabel}</span>
              {suggestions.map((item) => (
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
              {priorExchanges.length ? (
                <div className="ask-thread">
                  {priorExchanges.map((item) => (
                    <div key={item.id} className="thread-item">
                      <div className="thread-question">{item.question}</div>
                      <div className="thread-answer">{item.answer}</div>
                    </div>
                  ))}
                </div>
              ) : null}
              <div className="muted" style={{ marginBottom: "0.25rem" }}>
                {answerSource}
              </div>
              {asking ? (
                <div role="status" aria-live="polite">
                  {copy.askStages[askStage] ?? copy.askWorking}
                </div>
              ) : null}
              {whyText ? <div className="answer-note">{whyText}</div> : null}
              {answerClash ? <div className="answer-warning">{copy.memoryClash}</div> : null}
              {answer || !asking ? (
                <div aria-live="polite">{answer || copy.askEmpty}</div>
              ) : null}
              {answerRelated.length ? (
                <div className="related-memory">
                  <div className="muted">{copy.relatedTitle}</div>
                  {answerRelated.map((item, index) => (
                    <div key={`${item.text}-${index}`} className="citation-item">
                      <div className="briefing-line">{item.text}</div>
                      {item.meta ? <div className="citation-meta">{item.meta}</div> : null}
                    </div>
                  ))}
                </div>
              ) : null}
              {citations.length ? (
                <div style={{ marginTop: "0.75rem" }}>
                  <div className="muted">{copy.citationsTitle}</div>
                  {citations.map((citation, index) => (
                    <div key={`${citation.text}-${index}`} className="citation-item">
                      {citation.title || citation.date || citation.kind ? (
                        <div className="citation-meta">
                          {[citation.title, citation.date, citation.kind]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      ) : null}
                      <div className="briefing-line">{citation.text}</div>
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
