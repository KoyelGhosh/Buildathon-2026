import "server-only";
import { Geniffy, GeniffyError, NotFoundError } from "geniffy";
import { getConfig } from "@/lib/config/load";
import type {
  Allergy,
  DiagnosticTest,
  Medicine,
  MemoryBriefing,
  MemoryCitation,
  MemoryProvider,
  PatientRecordSet,
  SummaryResult,
  Visit
} from "@/lib/config/types";
import { answerMemory } from "@/lib/memory/demo";
import { buildSummary } from "@/lib/summary";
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
};

export type MemoryAnswerPayload = {
  answer: string;
  source: string;
  citations?: MemoryCitation[];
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
      integration: "carethread/0.1.0"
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

/** Geniffy notes for the summary cue. Empty text means nothing is held yet. */
export async function recallBriefing(
  patientId: string,
  cue: string
): Promise<MemoryBriefing> {
  if (memoryMode() === "demo") return { provider: "demo", text: "" };
  try {
    const bound = client().space(spaceForPatient(patientId));
    const text = await bound.briefing({ cue });
    return { provider: "geniffy", text: text.trim() };
  } catch (error) {
    logMemoryError("briefing", patientId, error);
    return { provider: fallbackProvider(), text: "" };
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
    const result = await bound.ask(question);
    return {
      provider: "geniffy",
      answer: result.answer?.trim() ?? "",
      message: result.message?.trim() ?? null,
      citations: result.memories.slice(0, 4).map((memory) => ({
        text: memory.text,
        date: memory.date ?? memory.said_at ?? null
      }))
    };
  } catch (error) {
    logMemoryError("ask", patientId, error);
    return { provider: fallbackProvider(), answer: "", message: null, citations: [] };
  }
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
  return { ...summary, memory };
}

/** Geniffy answer with citations, or the deterministic fallback when empty/failing. */
export async function answerMemoryQuestion(
  patientId: string,
  question: string,
  records: PatientRecordSet,
  hospitalNames: Record<string, string>
): Promise<MemoryAnswerPayload> {
  const config = getConfig();
  const result = await askPatientMemory(patientId, question);
  if (result.provider === "geniffy") {
    return {
      answer: result.answer || result.message || config.pages.summary.memoryEmpty,
      source: config.common.status.geniffyMemory,
      ...(result.citations.length ? { citations: result.citations } : {})
    };
  }
  if (result.provider === "unavailable") {
    return {
      answer: config.pages.summary.memoryUnavailable,
      source: config.common.status.memoryUnavailable
    };
  }
  return answerMemory(question, records, hospitalNames);
}
