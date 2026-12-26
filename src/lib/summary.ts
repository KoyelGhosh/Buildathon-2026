import { z } from "zod";
import { getConfig } from "@/lib/config/load";
import type {
  BriefingLine,
  Medicine,
  PatientRecordSet,
  SummaryResult
} from "@/lib/config/types";
import { computeAlerts } from "@/lib/alerts";
import { hospitalForDate, hospitalForTest, hospitalLabel } from "@/lib/hospital";

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}

function joinLines(lines: string[], empty: string, separator: string): string {
  return lines.length ? lines.join(separator) : empty;
}

function activeMedicines(records: PatientRecordSet): Medicine[] {
  return records.medicines.filter((medicine) => medicine.status === "active");
}

export function buildSummary(
  records: PatientRecordSet,
  reason: string
): SummaryResult {
  const config = getConfig();
  const memory = config.memory.briefing;
  const latestVisit = records.visits[0] ?? null;
  const episodeLimit = memory.recentLimit;

  const allergyLines = records.allergies.map((allergy) =>
    fill(memory.allergyTemplate, {
      name: allergy.name,
      date: allergy.recordedAt,
      hospital: hospitalLabel(hospitalForDate(records.visits, allergy.recordedAt))
    })
  );

  const episodeLines = records.visits.slice(0, episodeLimit).map((visit) =>
    fill(memory.episodeTemplate, {
      date: visit.date,
      hospital: hospitalLabel(visit.hospitalName),
      reason: visit.reason,
      diagnosis: visit.diagnosis
    })
  );

  const medicationLines = activeMedicines(records).map((medicine) =>
    fill(memory.medicationTemplate, {
      name: medicine.name,
      dose: medicine.dose,
      status: config.common.status.active
    })
  );

  const diagnosticLines = records.tests.slice(0, episodeLimit).map((test) =>
    fill(memory.diagnosticTemplate, {
      name: test.name,
      date: test.date,
      hospital: hospitalLabel(hospitalForTest(records.visits, test)),
      result: test.result
    })
  );

  const briefing: BriefingLine[] = [
    { label: memory.allergiesLabel, text: joinLines(allergyLines, memory.noAllergies, " ") },
    { label: memory.episodeLabel, text: joinLines(episodeLines, memory.noEpisodes, " ") },
    { label: memory.medicationsLabel, text: joinLines(medicationLines, memory.noMedications, " ") },
    { label: memory.diagnosticsLabel, text: joinLines(diagnosticLines, memory.noDiagnostics, " ") }
  ];

  const latestMedicines = latestVisit
    ? records.medicines.filter((medicine) => medicine.visitId === latestVisit.id)
    : [];
  const latestTests = latestVisit
    ? records.tests.filter((test) => test.visitId === latestVisit.id)
    : [];
  const priorTests = latestVisit
    ? records.tests.filter(
        (test) => test.visitId !== latestVisit.id && test.date < latestVisit.date
      )
    : [];

  const alerts = latestVisit
    ? computeAlerts({
        date: latestVisit.date,
        medicineNames: latestMedicines.map((medicine) => medicine.name),
        testNames: latestTests.map((test) => test.name),
        allergies: records.allergies
          .filter((allergy) => allergy.recordedAt <= latestVisit.date)
          .map((allergy) => ({
            ...allergy,
            hospitalName: hospitalForDate(records.visits, allergy.recordedAt)
          })),
        priorTests: priorTests.map((test) => ({
          ...test,
          hospitalName: hospitalForTest(records.visits, test)
        }))
      })
    : [];

  const words = briefing.reduce((count, line) => count + line.text.split(/\s+/).length, 0);
  const readSeconds = Math.max(
    memory.minimumReadSeconds,
    Math.round(words * memory.readSecondsPerWord)
  );

  return {
    cue: reason,
    briefing,
    alerts,
    readSeconds,
    source: config.common.status.demoMemory
  };
}

const assistSchema = z.object({
  interpretation: z.string().trim().min(1).max(200),
  suggestions: z.array(z.string().trim().min(3).max(140)).min(1).max(4)
});

export type QuestionAssist = {
  interpretation: string;
  suggestions: string[];
};

function logAssistError(status: number | null): void {
  console.warn(
    JSON.stringify({ type: "llm_error", op: "assist_question", status })
  );
}

/**
 * Optional OpenRouter helper: interprets the question and proposes follow-ups.
 * Returns null when no key is configured or anything fails; callers keep the
 * deterministic/Geniffy path. Never throws and never logs question or record text.
 */
export async function assistQuestion(
  question: string,
  records: PatientRecordSet
): Promise<QuestionAssist | null> {
  if (!getConfig().features.llmAssist) return null;
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return null;

  const context = {
    allergies: records.allergies.map((allergy) => allergy.name),
    activeMedicines: records.medicines
      .filter((medicine) => medicine.status === "active")
      .map((medicine) => medicine.name),
    tests: [...records.tests]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5)
      .map((test) => ({ name: test.name, date: test.date })),
    lastVisit: records.visits[0]
      ? { reason: records.visits[0].reason, diagnosis: records.visits[0].diagnosis }
      : null
  };

  let response: Response;
  try {
    response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL?.trim() || "openrouter/auto",
        temperature: 0.2,
        max_tokens: 300,
        messages: [
          {
            role: "system",
            content:
              "You help a clinical memory assistant. Interpret the user's question and propose up to 4 short follow-up questions answerable from the supplied record context. Never give diagnoses, prescriptions or medical advice. Never invent facts absent from the context. Reply with strict JSON only: {\"interpretation\":\"one short sentence saying what the question asks\",\"suggestions\":[\"question\",\"question\"]} with no markdown."
          },
          {
            role: "user",
            content: JSON.stringify({ question, context })
          }
        ]
      }),
      signal: AbortSignal.timeout(6000)
    });
  } catch {
    logAssistError(null);
    return null;
  }

  if (!response.ok) {
    logAssistError(response.status);
    return null;
  }

  try {
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== "string") return null;
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    const parsed = assistSchema.safeParse(JSON.parse(content.slice(start, end + 1)));
    if (!parsed.success) return null;
    const suggestions = [
      ...new Set(
        parsed.data.suggestions
          .map((item) => item.trim())
          .filter((item) => item.length > 0 && item !== question.trim())
      )
    ].slice(0, 4);
    if (!suggestions.length) return null;
    return { interpretation: parsed.data.interpretation, suggestions };
  } catch {
    logAssistError(response.status);
    return null;
  }
}
