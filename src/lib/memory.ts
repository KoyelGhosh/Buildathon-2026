import "server-only";
import { Geniffy, GeniffyError, NotFoundError, type Profile } from "geniffy";
import { getConfig } from "@/lib/config/load";
import type {
  Allergy,
  DiagnosticTest,
  Medicine,
  MemoryBriefing,
  MemoryBriefingPart,
  MemoryCitation,
  MemoryFact,
  MemoryProfile,
  MemoryProfileItem,
  MemoryProvider,
  PatientRecordSet,
  SummaryResult,
  Visit
} from "@/lib/config/types";
import { answerMemory, buildDemoExport, buildDemoProfile } from "@/lib/memory/demo";
import { assistQuestion, buildSummary } from "@/lib/summary";
import { buildVisitFactLines } from "@/lib/visit-facts";

export type MemoryMode = "geniffy" | "demo";
type ProviderSetting = "auto" | "geniffy" | "demo";

export type RememberVisitInput = {
  patientId: string;
  patientName: string;
  hospitalName: string;
  visit: Visit;
  medicines: Medicine[];
  allergies: Allergy[];
  tests: DiagnosticTest[];
};

export type RememberResult = {
  status: "saved" | "demo" | "unavailable";
  sourceId?: string;
};

export type AskMemoryResult = {
  provider: MemoryProvider;
  answer: string;
  message: string | null;
  citations: MemoryCitation[];
  why?: string | null;
  clash?: boolean;
  related?: MemoryBriefingPart[];
};

export type MemoryAnswerPayload = {
  answer: string;
  source: string;
  citations?: MemoryCitation[];
  why?: string | null;
  clash?: boolean;
  interpretation?: string;
  suggestions?: string[];
  related?: MemoryBriefingPart[];
};

const VISIT_TIMEZONE = "Asia/Kolkata";
const VISIT_EXTERNAL_PREFIX = "visit-";

function providerSetting(): ProviderSetting {
  const raw = process.env.MEMORY_PROVIDER?.trim().toLowerCase();
  if (raw === "geniffy" || raw === "demo") return raw;
  return "auto";
}

function hasApiKey(): boolean {
  return Boolean(process.env.GENIFFY_API_KEY?.trim());
}

/** `auto` uses Geniffy when a key is present, otherwise the local demo memory. */
export function memoryMode(): MemoryMode {
  const setting = providerSetting();
  if (setting === "demo") return "demo";
  if (setting === "geniffy") return "geniffy";
  return hasApiKey() ? "geniffy" : "demo";
}

export function visitExternalId(visitId: string): string {
  return `${VISIT_EXTERNAL_PREFIX}${visitId}`;
}

export function spaceForPatient(patientId: string): string {
  return `${getConfig().memory.spacePrefix}${patientId}`;
}

let cachedClient: Geniffy | null = null;

function client(): Geniffy {
  const apiKey = process.env.GENIFFY_API_KEY?.trim();
  if (!apiKey) throw new Error("GENIFFY_API_KEY is not configured");
  if (!cachedClient) {
    cachedClient = new Geniffy({
      apiKey,
      timeout: 20000,
      maxRetries: 1,
      integration: "mycuresync/0.1.0"
    });
  }
  return cachedClient;
}

const namedSpaces = new Map<string, string>();

async function spaceForWrite(patientId: string, patientName: string): Promise<Geniffy> {
  const space = spaceForPatient(patientId);
  const bound = client().space(space);
  const name = patientName.trim();
  if (name && namedSpaces.get(space) !== name) {
    await bound.setPerson(name);
    namedSpaces.set(space, name);
  }
  return bound;
}

function logMemoryError(op: string, patientId: string, error: unknown): void {
  const geniffyError = error instanceof GeniffyError ? error : null;
  console.warn(
    JSON.stringify({
      type: "memory_error",
      op,
      patientId,
      status: geniffyError?.status ?? null,
      code: geniffyError?.code ?? null,
      requestId: geniffyError?.requestId ?? null
    })
  );
}

function fallbackProvider(): MemoryProvider {
  return providerSetting() === "geniffy" ? "unavailable" : "demo";
}

/**
 * Save one approved visit as a single Geniffy source. Never throws: Postgres is
 * the record, so a failed memory write only reports "unavailable".
 */
export async function rememberVisit(input: RememberVisitInput): Promise<RememberResult> {
  if (memoryMode() === "demo") return { status: "demo" };

  try {
    const text = buildVisitFactLines({
      visit: input.visit,
      hospitalName: input.hospitalName,
      medicines: input.medicines,
      allergies: input.allergies,
      tests: input.tests
    })
      .join("\n")
      .trim();
    if (!text) return { status: "demo" };
    const bound = await spaceForWrite(input.patientId, input.patientName);
    const source = await bound.memories.add({
      text,
      title: `Visit on ${input.visit.date} at ${input.hospitalName}`,
      externalId: visitExternalId(input.visit.id),
      saidAt: input.visit.date,
      timezone: VISIT_TIMEZONE,
      labels: {
        kind: "visit",
        hospital_id: input.visit.hospitalId
      }
    });
    return { status: "saved", sourceId: source.id };
  } catch (error) {
    logMemoryError("remember", input.patientId, error);
    return { status: "unavailable" };
  }
}

/** Delete a visit's source after Postgres removed the visit. Missing source counts as deleted. */
export async function forgetVisit(
  patientId: string,
  visitId: string
): Promise<{ status: "deleted" | "demo" | "unavailable" }> {
  if (memoryMode() === "demo") return { status: "demo" };
  try {
    await client()
      .space(spaceForPatient(patientId))
      .sources.delete({ externalId: visitExternalId(visitId) });
    return { status: "deleted" };
  } catch (error) {
    if (error instanceof NotFoundError) return { status: "deleted" };
    logMemoryError("forget_visit", patientId, error);
    return { status: "unavailable" };
  }
}

/** Erase a patient's whole memory space (the "Forget me" path). */
export async function forgetPatientMemory(
  patientId: string
): Promise<{ status: "erased" | "unavailable" }> {
  if (memoryMode() === "demo") return { status: "erased" };
  const space = spaceForPatient(patientId);
  try {
    await client().forgetSpace(space);
    namedSpaces.delete(space);
    return { status: "erased" };
  } catch (error) {
    logMemoryError("forget_space", patientId, error);
    return { status: "unavailable" };
  }
}

const EMPTY_PARTS: MemoryBriefingPart[] = [];

function dateOnly(value: string | null | undefined): string | null {
  return value ? value.slice(0, 10) : null;
}

function joinMeta(parts: (string | null | undefined)[]): string | null {
  const kept = parts.filter((item): item is string => Boolean(item && item.trim()));
  return kept.length ? kept.join(" · ") : null;
}

function emptyBriefing(provider: MemoryProvider): MemoryBriefing {
  return {
    provider,
    text: "",
    now: null,
    last: null,
    facts: [],
    episodes: EMPTY_PARTS,
    lessons: EMPTY_PARTS,
    intentions: EMPTY_PARTS,
    updatedAt: null,
    updating: false
  };
}

/** Geniffy notes and their parts for the summary cue. Empty text means nothing is held yet. */
export async function recallBriefing(
  patientId: string,
  cue: string
): Promise<MemoryBriefing> {
  if (memoryMode() === "demo") return emptyBriefing("demo");
  try {
    const config = getConfig();
    const bound = client().space(spaceForPatient(patientId));
    const full = await bound.briefingFull({ cue });
    const limit = config.memory.briefing.recentLimit;
    const state = full.now[0];
    const now = state
      ? {
          status: state.status?.trim() || null,
          focus: state.focus?.trim() || null,
          goal: state.goal?.trim() || null,
          nextSteps: state.next_steps.map((step) => step.trim()).filter(Boolean),
          updatedAt: state.updated_at
        }
      : null;
    const latest = full.last?.length ? full.last[full.last.length - 1] : null;
    const last: MemoryBriefingPart | null = latest
      ? {
          title: latest.title ?? null,
          text: latest.what_happened ?? latest.outcome ?? latest.title ?? "",
          meta: joinMeta([
            dateOnly(latest.ended_at ?? latest.started_at),
            latest.what_happened ? latest.outcome : null
          ])
        }
      : null;
    const facts: MemoryFact[] = full.memories
      .slice(0, config.memory.briefing.factLimit)
      .map((memory) => ({
        text: memory.text.trim(),
        date: dateOnly(memory.date ?? memory.said_at ?? memory.learned_at),
        kind: memory.kind?.trim() || null
      }))
      .filter((fact) => fact.text.length > 0);
    const episodes: MemoryBriefingPart[] = full.episodes
      .filter((episode) => !latest || episode.id !== latest.id)
      .slice(0, limit)
      .map((episode) => ({
        title: episode.title ?? null,
        text: episode.what_happened ?? episode.outcome ?? episode.title ?? "",
        meta: joinMeta([
          dateOnly(episode.ended_at ?? episode.started_at),
          episode.what_happened ? episode.outcome : null
        ])
      }))
      .filter((part) => part.text.trim().length > 0);
    const lessons: MemoryBriefingPart[] = full.lessons
      .map((lesson) => ({
        title: null,
        text: lesson.statement ?? "",
        meta: joinMeta([lesson.why, lesson.applies_when])
      }))
      .filter((part) => part.text.trim().length > 0);
    const intentions: MemoryBriefingPart[] = full.due
      .filter((item) => item.status !== "done" && item.status !== "dropped")
      .map((item) => ({
        id: item.id,
        title: null,
        text: item.what ?? "",
        meta: joinMeta([
          item.overdue ? config.pages.summary.memoryOverdueLabel : null,
          item.due ?? item.when ?? dateOnly(item.at)
        ])
      }))
      .filter((part) => part.text.trim().length > 0);
    const learnedDates = full.memories
      .map((memory) => memory.learned_at)
      .filter((value): value is string => Boolean(value))
      .sort();
    return {
      provider: "geniffy",
      text: full.briefing.trim(),
      now,
      last,
      facts,
      episodes,
      lessons,
      intentions,
      updatedAt: learnedDates.length ? dateOnly(learnedDates[learnedDates.length - 1]) : null,
      updating: Boolean(full.unread?.turns?.length)
    };
  } catch (error) {
    logMemoryError("briefing", patientId, error);
    return emptyBriefing(fallbackProvider());
  }
}

function profileItemFrom(raw: unknown): MemoryProfileItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as {
    statement?: unknown;
    value?: unknown;
    since?: unknown;
    clash?: unknown;
  };
  const text = [item.statement, item.value]
    .find((value): value is string => typeof value === "string" && value.trim().length > 0)
    ?.trim();
  if (!text) return null;
  return {
    text,
    since: typeof item.since === "string" ? dateOnly(item.since) : null,
    clash: Boolean(item.clash)
  };
}

function normalizeProfile(profile: Profile): MemoryProfile {
  const lasting = (profile.lasting as unknown[])
    .map(profileItemFrom)
    .filter((item): item is MemoryProfileItem => item !== null);
  const current = (profile.current as unknown[])
    .map(profileItemFrom)
    .filter((item): item is MemoryProfileItem => item !== null);
  const seen = new Set<string>();
  const clashes: MemoryProfileItem[] = [];
  for (const item of [...lasting, ...current]) {
    if (!item.clash || seen.has(item.text)) continue;
    seen.add(item.text);
    clashes.push(item);
  }
  return {
    provider: "geniffy",
    lasting,
    current,
    clashes,
    memoryCount: profile.memories ?? 0
  };
}

function unavailableProfile(): MemoryProfile {
  return {
    provider: "unavailable",
    lasting: [],
    current: [],
    clashes: [],
    memoryCount: 0
  };
}

/** Lasting and current traits from Geniffy, or the deterministic Postgres profile. */
export async function getPatientProfile(
  patientId: string,
  patientName: string,
  records: PatientRecordSet,
  hospitalNames: Record<string, string>
): Promise<MemoryProfile> {
  if (memoryMode() === "demo") return buildDemoProfile(records, hospitalNames);
  try {
    const bound = client().space(spaceForPatient(patientId));
    const profile = await bound.profile(patientName);
    return normalizeProfile(profile);
  } catch (error) {
    logMemoryError("profile", patientId, error);
    if (fallbackProvider() === "demo") return buildDemoProfile(records, hospitalNames);
    return unavailableProfile();
  }
}

/** Full memory export for the patient's own space; demo mode exports Postgres records. */
export async function exportPatientMemory(
  patientId: string,
  patientName: string,
  records: PatientRecordSet
): Promise<Record<string, unknown> | null> {
  if (memoryMode() === "demo") return buildDemoExport(patientId, patientName, records);
  try {
    const bound = client().space(spaceForPatient(patientId));
    const exported = await bound.export();
    return {
      provider: "geniffy",
      patient: { id: patientId, name: patientName },
      space: spaceForPatient(patientId),
      ...(exported as unknown as Record<string, unknown>)
    };
  } catch (error) {
    logMemoryError("export", patientId, error);
    if (fallbackProvider() === "demo") return buildDemoExport(patientId, patientName, records);
    return null;
  }
}

/** Mark a Geniffy follow-up/intention done or dropped. Never throws. */
export async function setPatientIntention(
  patientId: string,
  intentionId: number,
  status: "done" | "dropped"
): Promise<boolean> {
  if (memoryMode() === "demo") return false;
  try {
    await client()
      .space(spaceForPatient(patientId))
      .setIntention(intentionId, status);
    return true;
  } catch (error) {
    logMemoryError("set_intention", patientId, error);
    return false;
  }
}

export type MemoryUsageSummary = {
  plan: string;
  trial: boolean;
  answers: number;
  includedAnswers: number;
  waitingTokens: number;
  learnedTokens: number;
  includedTokens: number;
  periodEnd: string | null;
  state: string;
};

/** Account-level Geniffy usage for the dev/admin surface; null when unavailable. */
export async function getMemoryUsage(): Promise<MemoryUsageSummary | null> {
  if (memoryMode() === "demo") return null;
  try {
    const usage = await client().usage();
    return {
      plan: usage.plan,
      trial: usage.trial,
      answers: usage.answers,
      includedAnswers: usage.included_answers,
      waitingTokens: usage.waiting_tokens,
      learnedTokens: usage.learned_tokens,
      includedTokens: usage.included_tokens,
      periodEnd: usage.period_end ?? null,
      state: usage.state
    };
  } catch (error) {
    logMemoryError("usage", "account", error);
    return null;
  }
}

export async function askPatientMemory(
  patientId: string,
  question: string
): Promise<AskMemoryResult> {
  if (memoryMode() === "demo") {
    return { provider: "demo", answer: "", message: null, citations: [] };
  }
  try {
    const bound = client().space(spaceForPatient(patientId));
    const [result, relatedFull] = await Promise.all([
      bound.ask(question),
      bound.searchFull(question).catch(() => null)
    ]);
    const related = relatedFromSearch(relatedFull);
    return {
      provider: "geniffy",
      answer: result.answer?.trim() ?? "",
      message: result.message?.trim() ?? null,
      citations: result.memories.slice(0, 4).map((memory) => ({
        text: memory.text,
        date: memory.date ?? memory.said_at ?? null,
        title: memory.source?.title ?? null,
        kind: memory.kind ?? null
      })),
      why: result.why ?? null,
      clash: Boolean(result.clash),
      ...(related.length ? { related } : {})
    };
  } catch (error) {
    logMemoryError("ask", patientId, error);
    return { provider: fallbackProvider(), answer: "", message: null, citations: [] };
  }
}

function relatedFromSearch(
  full: Awaited<ReturnType<ReturnType<Geniffy["space"]>["searchFull"]>> | null
): MemoryBriefingPart[] {
  if (!full) return [];
  const out: MemoryBriefingPart[] = [];
  for (const episode of full.episodes.slice(0, 2)) {
    const text = (episode.what_happened ?? episode.outcome ?? episode.title ?? "").trim();
    if (!text) continue;
    out.push({
      title: episode.title ?? null,
      text,
      meta: joinMeta([
        dateOnly(episode.ended_at ?? episode.started_at),
        episode.what_happened ? episode.outcome : null
      ])
    });
  }
  for (const lesson of full.lessons.slice(0, 2)) {
    const text = (lesson.statement ?? "").trim();
    if (!text) continue;
    out.push({ title: null, text, meta: joinMeta([lesson.why, lesson.applies_when]) });
  }
  for (const item of full.intentions
    .filter((intention) => intention.status !== "done" && intention.status !== "dropped")
    .slice(0, 2)) {
    const text = (item.what ?? "").trim();
    if (!text) continue;
    out.push({
      title: null,
      text,
      meta: joinMeta([item.due ?? item.when ?? dateOnly(item.at)])
    });
  }
  return out.slice(0, 5);
}

function buildSuggestedQuestions(
  records: PatientRecordSet,
  memory: MemoryBriefing
): string[] {
  const out: string[] = [];
  if (records.allergies.length) {
    out.push("What allergies are recorded for this patient?");
  }
  const tests = [...records.tests].sort((a, b) => b.date.localeCompare(a.date));
  if (tests.length) {
    out.push(`What was the result of the recent ${tests[0].name}?`);
  }
  if (records.medicines.some((medicine) => medicine.status === "active")) {
    out.push("Which medicines is this patient currently taking?");
  }
  if (records.visits.length) {
    out.push("What treatment was given at the last visit?");
  }
  if (memory.intentions.length) {
    out.push("What follow-up is due and when?");
  }
  return [...new Set(out)].slice(0, 5);
}

/** Postgres-built summary and alerts stay exact; Geniffy only adds notes. */
export async function buildSummaryWithMemory(
  patientId: string,
  records: PatientRecordSet,
  cue: string,
  hospitalNames: Record<string, string>
): Promise<SummaryResult> {
  const config = getConfig();
  const summary = buildSummary(records, cue, hospitalNames);
  const memory = await recallBriefing(patientId, cue);
  if (memory.provider === "geniffy") {
    summary.source = config.common.status.geniffyMemory;
  } else if (memory.provider === "unavailable") {
    summary.source = config.common.status.memoryUnavailable;
  }
  return {
    ...summary,
    memory,
    suggestedQuestions: buildSuggestedQuestions(records, memory)
  };
}

/** Geniffy answer with citations, or the deterministic fallback when empty/failing. */
export async function answerMemoryQuestion(
  patientId: string,
  question: string,
  records: PatientRecordSet,
  hospitalNames: Record<string, string>
): Promise<MemoryAnswerPayload> {
  const config = getConfig();
  const [result, assist] = await Promise.all([
    askPatientMemory(patientId, question),
    assistQuestion(question, records)
  ]);
  const assistFields = assist
    ? { interpretation: assist.interpretation, suggestions: assist.suggestions }
    : {};
  if (result.provider === "geniffy") {
    return {
      answer: result.answer || result.message || config.pages.summary.memoryEmpty,
      source: config.common.status.geniffyMemory,
      ...(result.citations.length ? { citations: result.citations } : {}),
      ...(result.why ? { why: result.why } : {}),
      ...(result.clash ? { clash: true } : {}),
      ...(result.related?.length ? { related: result.related } : {}),
      ...assistFields
    };
  }
  if (result.provider === "unavailable") {
    return {
      answer: config.pages.summary.memoryUnavailable,
      source: config.common.status.memoryUnavailable,
      ...assistFields
    };
  }
  return { ...answerMemory(question, records, hospitalNames), ...assistFields };
}
