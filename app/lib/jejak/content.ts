import "server-only";
import { pickLocalizedText } from "@/lib/i18n/locales";
import {
  JEJAK_CASES,
  getJejakCaseById,
  getJejakCaseByLanguage,
  getJejakCaseBySlug,
  getJejakScene,
  type JejakCase,
} from "../../../content/jejak";
import type {
  JejakChapter,
  JejakExercise,
  JejakScene,
  JejakText,
} from "../../../content/jejak/types";

export type { JejakCase, JejakChapter, JejakExercise, JejakScene, JejakText };

export interface JejakExerciseDto {
  id: string;
  type: JejakExercise["type"];
  skill: JejakExercise["skill"];
  prompt: string;
  promptSupport: JejakText | null;
  choices: Array<{ id: string; text: string }>;
}

export interface JejakSceneDto {
  id: string;
  slug: string;
  chapterId: string;
  chapterSlug: string;
  chapterTitle: string;
  chapterTitleEn?: string;
  chapterNativeTitle: string;
  chapterNo: number;
  sceneNo: number;
  title: string;
  titleEn?: string;
  nativeTitle: string;
  setting: string;
  settingEn?: string;
  settingJa?: string;
  estimatedMinutes: number;
  hook: string;
  hookEn?: string;
  hookJa?: string;
  languageCode: string;
  tier: string;
  level: string;
  caseId: string;
  caseSlug: string;
  caseTitle: string;
  caseTitleEn?: string;
  caseNativeTitle: string;
  palette: string;
  contentWarning: JejakText;
  lines: Array<{
    id: string;
    speaker: string | null;
    text: string;
    reading: string | null;
    romanization: string | null;
    translation: JejakText;
  }>;
  exercises: JejakExerciseDto[];
  vocabulary: Array<{
    term: string;
    reading?: string;
    romanization?: string;
    gloss: JejakText;
  }>;
  completed: boolean;
  totalScenes: number;
  nextScene: { id: string; slug: string; title: string } | null;
  previousScene: { id: string; slug: string; title: string } | null;
}

export interface JejakCaseDto {
  id: string;
  slug: string;
  languageCode: string;
  framework: string;
  level: string;
  tier: string;
  title: string;
  nativeTitle: string;
  titleTranslation: JejakText;
  logline: string;
  loglineEn?: string;
  loglineJa?: string;
  setting: string;
  settingEn?: string;
  settingJa?: string;
  palette: string;
  contentWarning: JejakText;
  estimatedMinutes: number;
  status: "beta";
  chapters: Array<{
    id: string;
    slug: string;
    chapterNo: number;
    title: string;
    titleEn?: string;
    nativeTitle: string;
    summary: string;
    summaryEn?: string;
    summaryJa?: string;
    completed: number;
    total: number;
    locked: boolean;
    scenes: Array<{
      id: string;
      slug: string;
      sceneNo: number;
      title: string;
      titleEn?: string;
      nativeTitle: string;
      estimatedMinutes: number;
      completed: boolean;
      locked: boolean;
    }>;
  }>;
  evidence: Array<{
    id: string;
    title: string;
    titleEn?: string;
    titleJa?: string;
    body: JejakText;
    sceneId: string;
    collected: boolean;
  }>;
  deductionOptions: Array<{ id: string; text: string }>;
  cultureNotes: JejakCase["cultureNotes"];
  completed: boolean;
  stars: number;
  collectedClues: Array<{
    id: string;
    title: string;
    titleEn?: string;
    titleJa?: string;
    body: JejakText;
  }>;
  nextScene: { id: string; slug: string; title: string; chapterSlug: string } | null;
  totalScenes: number;
  completedScenes: number;
  progressPercent: number;
}

export function localizedJejakText(
  value: JejakText,
  locale: string,
): string {
  return pickLocalizedText(value, locale);
}

export function listJejakCases(): JejakCase[] {
  return JEJAK_CASES;
}

export function findJejakCaseById(caseId: string): JejakCase | null {
  return getJejakCaseById(caseId);
}

export function findJejakCaseBySlug(
  language: string,
  slug: string,
): JejakCase | null {
  return getJejakCaseBySlug(language, slug);
}

export function findJejakCaseForLanguage(language: string): JejakCase | null {
  return getJejakCaseByLanguage(language);
}

export function findJejakScene(
  caseId: string,
  sceneId: string,
): { case: JejakCase; scene: JejakScene; chapter: JejakChapter } | null {
  const found = getJejakScene(caseId, sceneId);
  if (!found) return null;
  const chapter = found.case.chapters.find((item) =>
    item.scenes.some((scene) => scene.id === sceneId),
  );
  if (!chapter) return null;
  return { case: found.case, scene: found.scene, chapter };
}

export function allJejakScenes(caseItem: JejakCase): JejakScene[] {
  return caseItem.chapters.flatMap((chapter) => chapter.scenes);
}

export function chapterForScene(
  caseItem: JejakCase,
  sceneId: string,
): JejakChapter | null {
  return (
    caseItem.chapters.find((chapter) =>
      chapter.scenes.some((scene) => scene.id === sceneId),
    ) ?? null
  );
}

export function nextSceneInCase(
  caseItem: JejakCase,
  sceneId: string,
): { scene: JejakScene; chapter: JejakChapter } | null {
  const scenes = allJejakScenes(caseItem);
  const index = scenes.findIndex((scene) => scene.id === sceneId);
  if (index < 0) return null;
  const next = scenes[index + 1];
  if (!next) return null;
  const chapter = chapterForScene(caseItem, next.id);
  return chapter ? { scene: next, chapter } : null;
}

export function previousSceneInCase(
  caseItem: JejakCase,
  sceneId: string,
): { scene: JejakScene; chapter: JejakChapter } | null {
  const scenes = allJejakScenes(caseItem);
  const index = scenes.findIndex((scene) => scene.id === sceneId);
  if (index <= 0) return null;
  const previous = scenes[index - 1];
  const chapter = chapterForScene(caseItem, previous.id);
  return chapter ? { scene: previous, chapter } : null;
}

export function sanitizeExercise(exercise: JejakExercise): JejakExerciseDto {
  return {
    id: exercise.id,
    type: exercise.type,
    skill: exercise.skill,
    prompt: exercise.prompt,
    promptSupport: exercise.promptSupport ?? null,
    choices: exercise.choices.map((choice) => ({
      id: choice.id,
      text: choice.text,
    })),
  };
}

export function caseSceneIndex(caseItem: JejakCase, sceneId: string): number {
  return allJejakScenes(caseItem).findIndex((scene) => scene.id === sceneId);
}
