import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  isLanguageCode,
  levelsForLanguage,
  type LanguageCode,
} from "@/lib/i18n/locales";

/**
 * Cambridge pathway metadata (content source:
 * `content/curricula/cambridge/pathway.json`).
 *
 * The pathway is a *pedagogical alignment* between five Cambridge stages and
 * the five story tiers that every content language already has. It is not an
 * official Cambridge qualification; the pack's `disclaimer` says so and the
 * practice screen renders it next to the stage objectives.
 */

export interface CambridgeText {
  id: string;
  en: string;
  ja?: string;
}

export interface CambridgeStrand {
  id: "reading" | "vocabulary" | "grammar" | "culture" | string;
  label: CambridgeText;
  objective: CambridgeText;
}

export interface CambridgeStage {
  id: string;
  tier: string;
  label: string;
  stageRange: string;
  cefr: string;
  ageRange: string;
  summary: CambridgeText;
  strands: CambridgeStrand[];
  assessment: CambridgeText;
}

export interface CambridgeLanguageStage {
  focus: CambridgeText;
}

export interface CambridgeLanguage {
  code: LanguageCode;
  official: boolean;
  syllabus: CambridgeText;
  scriptNote?: CambridgeText;
  stages: Record<string, CambridgeLanguageStage>;
}

export interface CambridgePathway {
  schemaVersion: string;
  contentVersion: string;
  framework: "Cambridge";
  disclaimer: CambridgeText;
  stages: CambridgeStage[];
  languages: CambridgeLanguage[];
}

export const CAMBRIDGE_TIERS = ["T1", "T2", "T3", "T4", "T5"] as const;
export type CambridgeTier = (typeof CAMBRIDGE_TIERS)[number];

const globalCache = globalThis as unknown as {
  __langoCambridgePathway?: CambridgePathway;
};

function load(): CambridgePathway {
  const path = join(
    process.cwd(),
    "content",
    "curricula",
    "cambridge",
    "pathway.json",
  );
  const parsed = JSON.parse(readFileSync(path, "utf8")) as CambridgePathway;
  if (
    parsed.framework !== "Cambridge" ||
    !Array.isArray(parsed.stages) ||
    parsed.stages.length !== CAMBRIDGE_TIERS.length ||
    !Array.isArray(parsed.languages) ||
    parsed.languages.length === 0
  ) {
    throw new Error("Cambridge pathway content is incomplete");
  }
  return parsed;
}

export function getCambridgePathway(): CambridgePathway {
  globalCache.__langoCambridgePathway ??= load();
  return globalCache.__langoCambridgePathway;
}

export function getCambridgeLanguage(
  code: string,
): CambridgeLanguage | null {
  if (!isLanguageCode(code)) return null;
  return (
    getCambridgePathway().languages.find((entry) => entry.code === code) ?? null
  );
}

export function getCambridgeStageByTier(tier: string): CambridgeStage | null {
  return getCambridgePathway().stages.find((stage) => stage.tier === tier) ?? null;
}

export function getCambridgeStageById(id: string): CambridgeStage | null {
  return getCambridgePathway().stages.find((stage) => stage.id === id) ?? null;
}

export function isCambridgeStageId(value: string): boolean {
  return getCambridgePathway().stages.some((stage) => stage.id === value);
}

/**
 * Default stage for a learner. Prefer the learner's own curriculum level in
 * the selected language; otherwise translate the level of their profile
 * language by tier index (A1/N5/HSK1-2 → T1 … C1/N1/HSK6 → T5).
 */
export function tierForCurriculumLevel(
  level: string | null,
  language: LanguageCode,
  profileLanguage?: LanguageCode,
): CambridgeTier {
  const direct = level ? levelsForLanguage(language).indexOf(level as never) : -1;
  if (direct >= 0) return CAMBRIDGE_TIERS[Math.min(direct, 4)];

  if (profileLanguage && profileLanguage !== language) {
    const indirect = level
      ? levelsForLanguage(profileLanguage).indexOf(level as never)
      : -1;
    if (indirect >= 0) return CAMBRIDGE_TIERS[Math.min(indirect, 4)];
  }

  // `User.cefrLevel` is a plain CEFR code even for JLPT/HSK learners.
  const cefr = ["A1", "A2", "B1", "B2", "C1"].indexOf(level ?? "");
  if (cefr >= 0) return CAMBRIDGE_TIERS[cefr];

  return "T1";
}
