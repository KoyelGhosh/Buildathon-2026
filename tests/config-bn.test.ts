import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { siteConfigSchema } from "../src/lib/config/schema.ts";

const base = JSON.parse(
  readFileSync(new URL("../src/data/config.json", import.meta.url), "utf8")
) as Record<string, unknown>;
const bnRaw = JSON.parse(
  readFileSync(new URL("../src/data/config.bn.json", import.meta.url), "utf8")
) as Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function mergeCopy(baseValue: unknown, override: unknown): unknown {
  if (!isRecord(baseValue) || !isRecord(override)) return override;
  const merged: Record<string, unknown> = { ...baseValue };
  for (const [key, value] of Object.entries(override)) {
    const current = merged[key];
    merged[key] = isRecord(current) && isRecord(value) ? mergeCopy(current, value) : value;
  }
  return merged;
}

const merged = mergeCopy(base, bnRaw) as Record<string, unknown>;

const INHERITED_FROM_BASE = new Set([
  "features",
  "memory.spacePrefix",
  "memory.briefing",
  "alerts.repeatTestWindowDays",
  "alerts.staleTestDays",
  "alerts.drugGroups",
  "memory.ask.intents"
]);

const STABLE_EXACT = new Set([
  "meta.appName",
  "meta.titleTemplate",
  "brand.name",
  "brand.seal",
  "theme.defaultMode",
  "theme.storageKey",
  "common.voice.enLabel",
  "common.voice.bnLabel",
  "common.language.enShort",
  "common.language.bnShort",
  "pages.login.titleEmphasis",
  "pages.patientDetail.titleTemplate",
  "pages.patientDetail.allergySeverityTemplate",
  "pages.patientDetail.clinical.medicines.doseAria",
  "pages.newVisit.titleEmphasisTemplate",
  "pages.summary.titleEmphasisTemplate",
  "pages.patientPortal.requests.recordDetailsTemplate",
  "pages.overview.story.sections[3].cards[0].label",
  "pages.summary.quickQuestions[3]",
  "memory.ask.joinSeparator",
  "memory.ask.listSeparator",
  "memory.ask.allergyItemTemplate"
]);

function isStableString(path: string): boolean {
  if (STABLE_EXACT.has(path)) return true;
  if (/\.(href|id|index|variant|tone|valueSource|value|bengaliLabel|bengaliHeadline)$/.test(path)) {
    return true;
  }
  if (/\.presets\[\d+\]\.values\./.test(path)) return true;
  if (/\.options\[\d+\]\.value$/.test(path)) return true;
  if (/\.previewTitle$/.test(path)) return true;
  if (/\.bengaliHeadline$/.test(path)) return true;
  return false;
}

function missingPaths(baseValue: unknown, bnValue: unknown, path: string, out: string[]): void {
  if (INHERITED_FROM_BASE.has(path)) return;
  if (isRecord(baseValue)) {
    for (const key of Object.keys(baseValue)) {
      const nextPath = path ? `${path}.${key}` : key;
      if (INHERITED_FROM_BASE.has(nextPath)) continue;
      if (!isRecord(bnValue) || !(key in bnValue)) {
        out.push(nextPath);
        continue;
      }
      missingPaths(baseValue[key], bnValue[key], nextPath, out);
    }
    return;
  }
  if (Array.isArray(baseValue)) {
    if (!Array.isArray(bnValue) || baseValue.length !== bnValue.length) {
      out.push(path);
      return;
    }
    baseValue.forEach((item, index) =>
      missingPaths(item, bnValue[index], `${path}[${index}]`, out)
    );
  }
}

type Leaf = { path: string; base: string; bn: string };

function leaves(baseValue: unknown, bnValue: unknown, path: string, out: Leaf[]): void {
  if (INHERITED_FROM_BASE.has(path)) return;
  if (typeof baseValue === "string" && typeof bnValue === "string") {
    out.push({ path, base: baseValue, bn: bnValue });
    return;
  }
  if (Array.isArray(baseValue) && Array.isArray(bnValue)) {
    baseValue.forEach((item, index) =>
      leaves(item, bnValue[index], `${path}[${index}]`, out)
    );
    return;
  }
  if (isRecord(baseValue) && isRecord(bnValue)) {
    for (const key of Object.keys(baseValue)) {
      leaves(baseValue[key], bnValue[key], path ? `${path}.${key}` : key, out);
    }
  }
}

function placeholderNames(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

test("Bengali override covers every user-facing copy key", () => {
  const missing: string[] = [];
  missingPaths(base, bnRaw, "", missing);
  assert.deepEqual(missing, []);
});

test("Bengali copy is translated and keeps every template placeholder", () => {
  const all: Leaf[] = [];
  leaves(base, bnRaw, "", all);

  for (const leaf of all) {
    assert.deepEqual(
      placeholderNames(leaf.bn),
      placeholderNames(leaf.base),
      `placeholder mismatch at ${leaf.path}`
    );
    if (isStableString(leaf.path)) continue;
    if (leaf.bn === leaf.base) {
      assert.fail(`untranslated Bengali copy at ${leaf.path}: ${JSON.stringify(leaf.bn)}`);
    }
  }
});

test("Bengali ask intents keep base intent ids and add Bengali keywords", () => {
  const baseIntents = (base.memory as { ask: { intents: Array<{ id: string; keywords: string[] }> } })
    .ask.intents;
  const bnIntents = (bnRaw.memory as { ask: { intents: Array<{ id: string; keywords: string[] }> } })
    .ask.intents;
  assert.deepEqual(
    bnIntents.map((intent) => intent.id),
    baseIntents.map((intent) => intent.id)
  );
  bnIntents.forEach((intent, index) => {
    assert.ok(intent.keywords.length >= baseIntents[index].keywords.length);
    assert.ok(intent.keywords.some((keyword) => /[\u0980-\u09FF]/.test(keyword)));
  });
});

test("merged Bengali config validates and keeps clinical/stable values from base", () => {
  const parsed = siteConfigSchema.parse(merged) as {
    features: unknown;
    memory: { spacePrefix: string };
    alerts: { drugGroups: unknown };
    navigation: { items: Array<{ id: string; href?: string }> };
  };
  const baseParsed = siteConfigSchema.parse(base) as typeof parsed;
  assert.deepEqual(parsed.features, baseParsed.features);
  assert.equal(parsed.memory.spacePrefix, baseParsed.memory.spacePrefix);
  assert.deepEqual(parsed.alerts.drugGroups, baseParsed.alerts.drugGroups);
  assert.deepEqual(
    parsed.navigation.items.map((item) => [item.id, item.href]),
    baseParsed.navigation.items.map((item) => [item.id, item.href])
  );
});
