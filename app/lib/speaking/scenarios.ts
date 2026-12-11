import "server-only";

import rawScenarios from "../../../content/speaking/scenarios.json";
import rawCulture from "../../../content/speaking/culture.json";
import { LANGUAGE_CODES, type LanguageCode } from "@/lib/i18n/locales";

/**
 * Server-only scenario catalogue, split in two layers:
 *
 * 1. **shared** — six universal modes every language can play (free chat, cafe,
 *    airport, homestay, shopping, work).
 * 2. **local** — three culture-specific modes per language (a Japanese
 *    konbini, an Indonesian warung, an Arabic majlis, …). A learner only ever
 *    sees the modes that belong to the language they are practising.
 *
 * `culture.json` holds one profile per language (politeness, service script,
 * norms, safe small talk, topics to avoid) so the prompt adapts to the culture
 * without repeating 45 scripts.
 *
 * This module must never be imported into a client component.
 */

export interface CultureProfile {
  addressForm: string;
  serviceScript: string;
  norms: string[];
  smallTalk: string[];
  avoid: string[];
}

export interface SpeakingScenario {
  id: string;
  mode: "free" | "roleplay";
  archetype: string;
  /** Display title: the native name for local modes, the English label for shared. */
  title: string;
  tiers: string[];
  aiRole: string;
  learnerRole: string;
  setting: string;
  goal: string;
  targetVocabulary: string[];
  /** Mode-specific cultural detail. Shared modes rely on the culture profile. */
  cultureNotes: string;
  safety: string[];
  openingStyle: string;
  source: "shared" | "local";
}

export type ScenariosForLanguage = {
  shared: SpeakingScenario[];
  local: SpeakingScenario[];
};

const PLACEHOLDER = /\b(todo|lorem|xxx|tbd|placeholder)\b/i;
const SLUG = /^[a-z0-9][a-z0-9-]{1,39}$/;

function fail(message: string): never {
  throw new Error(`content/speaking: ${message}`);
}

function required(
  value: string | undefined,
  where: string,
  field: string,
): string {
  const text = value?.trim();
  if (!text) fail(`${where} is missing ${field}`);
  if (PLACEHOLDER.test(text)) fail(`${where} has a placeholder in ${field}`);
  return text;
}

function requiredList(
  value: string[] | undefined,
  where: string,
  field: string,
): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    fail(`${where} is missing ${field}`);
  }
  return value.map((item) => required(item, where, field));
}

function normaliseScenario(
  raw: Record<string, unknown>,
  source: "shared" | "local",
): SpeakingScenario {
  const id = required(raw.id as string, `${source} scenario`, "id");
  if (!SLUG.test(id)) fail(`scenario id "${id}" must be a lowercase slug`);
  const where = `scenario "${id}"`;

  const mode = raw.mode === "free" ? "free" : "roleplay";
  const archetype = required(raw.archetype as string, where, "archetype");

  const title =
    source === "local"
      ? required(raw.title as string, where, "title")
      : required(raw.label as string, where, "label");

  const cultureNotes =
    source === "local"
      ? required(raw.cultureNotes as string, where, "cultureNotes")
      : "";

  return {
    id,
    mode,
    archetype,
    title,
    tiers: requiredList(raw.tiers as string[], where, "tiers"),
    aiRole: required(raw.aiRole as string, where, "aiRole"),
    learnerRole: required(raw.learnerRole as string, where, "learnerRole"),
    setting: required(raw.setting as string, where, "setting"),
    goal: required(raw.goal as string, where, "goal"),
    targetVocabulary: requiredList(
      raw.targetVocabulary as string[],
      where,
      "targetVocabulary",
    ),
    cultureNotes,
    safety: Array.isArray(raw.safety) ? (raw.safety as string[]) : [],
    openingStyle: required(raw.openingStyle as string, where, "openingStyle"),
    source,
  };
}

function loadCulture(): Map<string, CultureProfile> {
  const source = rawCulture as {
    version: string;
    profiles: Record<string, CultureProfile>;
  };
  const profiles = new Map<string, CultureProfile>();

  for (const code of LANGUAGE_CODES) {
    const profile = source.profiles?.[code];
    if (!profile) fail(`missing culture profile for "${code}"`);
    profiles.set(code, {
      addressForm: required(profile.addressForm, `culture "${code}"`, "addressForm"),
      serviceScript: required(
        profile.serviceScript,
        `culture "${code}"`,
        "serviceScript",
      ),
      norms: requiredList(profile.norms, `culture "${code}"`, "norms"),
      smallTalk: requiredList(profile.smallTalk, `culture "${code}"`, "smallTalk"),
      avoid: requiredList(profile.avoid, `culture "${code}"`, "avoid"),
    });
  }
  return profiles;
}

function loadScenarios(): {
  shared: SpeakingScenario[];
  local: Map<string, SpeakingScenario[]>;
  byId: Map<string, Map<string, SpeakingScenario>>;
} {
  const source = rawScenarios as {
    version: string;
    shared: Array<Record<string, unknown>>;
    local: Record<string, Array<Record<string, unknown>>>;
  };

  const seen = new Set<string>();
  const shared = (source.shared ?? []).map((entry) => {
    const scenario = normaliseScenario(entry, "shared");
    if (seen.has(scenario.id)) fail(`duplicate scenario id "${scenario.id}"`);
    seen.add(scenario.id);
    return scenario;
  });

  if (shared.length === 0) fail("no shared scenarios defined");

  const local = new Map<string, SpeakingScenario[]>();
  const byId = new Map<string, Map<string, SpeakingScenario>>();

  for (const code of LANGUAGE_CODES) {
    const entries = source.local?.[code] ?? [];
    if (entries.length === 0) fail(`language "${code}" has no local scenarios`);

    const list = entries.map((entry) => {
      const scenario = normaliseScenario(entry, "local");
      if (seen.has(scenario.id)) fail(`duplicate scenario id "${scenario.id}"`);
      seen.add(scenario.id);
      return scenario;
    });

    const index = new Map<string, SpeakingScenario>();
    for (const scenario of [...shared, ...list]) {
      index.set(scenario.id, scenario);
    }
    local.set(code, list);
    byId.set(code, index);
  }

  return { shared, local, byId };
}

const CULTURE = loadCulture();
const CATALOGUE = loadScenarios();

function resolveLanguage(language: string): LanguageCode {
  if ((LANGUAGE_CODES as readonly string[]).includes(language)) {
    return language as LanguageCode;
  }
  return "en";
}

export function getCultureProfile(language: string): CultureProfile {
  return CULTURE.get(resolveLanguage(language))!;
}

/** Modes available for one target language: shared first, then local. */
export function getSpeakingScenarios(
  language: string,
): ScenariosForLanguage {
  const code = resolveLanguage(language);
  return {
    shared: CATALOGUE.shared,
    local: CATALOGUE.local.get(code) ?? [],
  };
}

export function listSpeakingScenarios(language: string): SpeakingScenario[] {
  const { shared, local } = getSpeakingScenarios(language);
  return [...shared, ...local];
}

/** Throws when the mode does not exist for that language. */
export function getSpeakingScenario(
  id: string,
  language: string,
): SpeakingScenario {
  const scenario = CATALOGUE.byId.get(resolveLanguage(language))?.get(id);
  if (!scenario) {
    fail(`scenario "${id}" is not available for language "${language}"`);
  }
  return scenario;
}

export function isSpeakingScenarioId(
  id: string,
  language: string,
): boolean {
  return CATALOGUE.byId.get(resolveLanguage(language))?.has(id) ?? false;
}

/** i18n key for shared scenario titles; local modes use their native title. */
export function scenarioTitleKey(id: string): string {
  return `speaking.scenario.${id}.title`;
}
