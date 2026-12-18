import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { pickLocalizedText } from "@/lib/i18n/locales";
import type { Prisma } from "@/lib/generated/prisma/client";
import { awardXp, dateKeyInTimezone, touchStreak } from "@/lib/learning/progress";
import {
  allJejakScenes,
  chapterForScene,
  findJejakCaseById,
  findJejakCaseForLanguage,
  findJejakScene,
  nextSceneInCase,
  previousSceneInCase,
  sanitizeExercise,
  type JejakCase,
  type JejakCaseDto,
  type JejakScene,
  type JejakSceneDto,
} from "./content";

export const MAX_HEARTS = 5;
export const HEART_REGEN_MS = 30 * 60 * 1000;
export const JEJAK_SCENE_XP = 20;
export const JEJAK_CHAPTER_XP = 30;
export const JEJAK_CASE_XP = 80;
export const JEJAK_DEDUCTION_XP = 40;

const JEJAK_LESSON_PREFIX = "jejak-";
const JEJAK_WORLD_PREFIX = "jejak:";

interface JejakResumeState {
  currentSceneId?: string;
  deduction?: {
    optionId: string;
    evidenceIds: string[];
    timeline: string[];
    correct: boolean;
    stars: number;
    submittedAt: string;
  };
}

export interface JejakHeartState {
  hearts: number;
  max: number;
  nextHeartAt: string | null;
}

export type JejakQuestKey = "scene" | "correct" | "review";

export interface JejakQuest {
  key: JejakQuestKey;
  current: number;
  target: number;
  done: boolean;
  claimed: boolean;
  rewardXp: number;
}

export interface JejakHubData {
  language: string;
  case: JejakCaseDto | null;
  hearts: JejakHeartState;
  stats: {
    streak: number;
    xpTotal: number;
    level: number;
    minutesToday: number;
    goalMinutes: number;
  };
  quests: JejakQuest[];
  archive: {
    completedCases: number;
    stars: number;
    clues: number;
  };
  availability: Array<{
    code: string;
    label: string;
    available: boolean;
  }>;
}

export interface JejakSceneAccess {
  locked: boolean;
  lockReason: "chapter" | "scene" | null;
  scene: JejakSceneDto | null;
  case: JejakCase | null;
  chapterId: string | null;
  nextScene: { id: string; slug: string; title: string } | null;
  previousScene: { id: string; slug: string; title: string } | null;
}

export interface JejakSceneResult {
  sceneId: string;
  xpEarned: number;
  chapterXp: number;
  streakDays: number;
  hearts: number;
  nextScene: { id: string; slug: string; title: string } | null;
  chapterCompleted: boolean;
  caseCompleted: boolean;
  clue: {
    id: string;
    title: string;
    titleEn?: string;
    titleJa?: string;
    body: Record<string, string>;
  } | null;
}

function safeResumeState(value: Prisma.JsonValue | null): JejakResumeState {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as unknown as JejakResumeState;
}

function dayStart(timezone: string): Date {
  const key = dateKeyInTimezone(new Date(), timezone);
  return new Date(`${key}T00:00:00.000Z`);
}

function activityDate(timezone: string): Date {
  return dayStart(timezone);
}

function clampMinutes(value: number | undefined): number {
  return Math.max(0, Math.min(30, Math.round(value ?? 0)));
}

function isOrderingCorrect(
  exercise: { type: string; answerOrder?: string[] },
  order: string[] | undefined,
): boolean {
  if (exercise.type !== "ordering" || !exercise.answerOrder || !order) return false;
  return (
    exercise.answerOrder.length === order.length &&
    exercise.answerOrder.every((value, index) => value === order[index])
  );
}

function correctAnswerText(exercise: {
  type: string;
  answerId?: string;
  answerOrder?: string[];
  choices: Array<{ id: string; text: string }>;
}): string {
  if (exercise.type === "ordering" && exercise.answerOrder) {
    return exercise.answerOrder
      .map((id) => exercise.choices.find((choice) => choice.id === id)?.text ?? id)
      .join(" ");
  }
  return (
    exercise.choices.find((choice) => choice.id === exercise.answerId)?.text ?? ""
  );
}

async function readHearts(
  userId: string,
): Promise<{ hearts: number; updatedAt: Date; nextHeartAt: Date | null }> {
  const stats = prisma
    ? await prisma.userStats.findUnique({ where: { userId } })
    : null;
  const baseHearts = stats?.hearts ?? MAX_HEARTS;
  const updatedAt = stats?.heartsUpdatedAt ?? new Date();
  const regen = Math.floor(
    Math.max(0, Date.now() - updatedAt.getTime()) / HEART_REGEN_MS,
  );
  const hearts = Math.min(MAX_HEARTS, baseHearts + regen);
  const nextHeartAt =
    hearts >= MAX_HEARTS
      ? null
      : new Date(updatedAt.getTime() + (regen + 1) * HEART_REGEN_MS);
  return { hearts, updatedAt, nextHeartAt };
}

export async function getJejakHearts(userId: string): Promise<JejakHeartState> {
  const state = await readHearts(userId);
  return {
    hearts: state.hearts,
    max: MAX_HEARTS,
    nextHeartAt: state.nextHeartAt?.toISOString() ?? null,
  };
}

/**
 * Applies heart regeneration inside a transaction. Returns the number of hearts
 * available before any optional consumption performed by the caller.
 */
async function regenHeartsInTransaction(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<number> {
  const stats = await tx.userStats.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
  const regen = Math.floor(
    Math.max(0, Date.now() - stats.heartsUpdatedAt.getTime()) / HEART_REGEN_MS,
  );
  if (regen <= 0 || stats.hearts >= MAX_HEARTS) return stats.hearts;
  const hearts = Math.min(MAX_HEARTS, stats.hearts + regen);
  const lastRegenAt = new Date(
    stats.heartsUpdatedAt.getTime() + regen * HEART_REGEN_MS,
  );
  await tx.userStats.update({
    where: { userId },
    data: {
      hearts,
      heartsUpdatedAt: hearts >= MAX_HEARTS ? stats.heartsUpdatedAt : lastRegenAt,
    },
  });
  return hearts;
}

async function completedSceneRows(
  userId: string,
  caseItem: JejakCase,
): Promise<Array<{ sceneId: string; status: string }>> {
  if (!prisma) return [];
  const sceneIds = allJejakScenes(caseItem).map((scene) => scene.id);
  return prisma.storySceneProgress.findMany({
    where: {
      userId,
      sceneId: { in: sceneIds },
      status: "completed",
    },
    select: { sceneId: true, status: true },
  });
}

function completedSet(rows: Array<{ sceneId: string }>): Set<string> {
  return new Set(rows.map((row) => row.sceneId));
}

function lockState(
  caseItem: JejakCase,
  scene: JejakScene,
  completed: Set<string>,
): { locked: boolean; reason: "chapter" | "scene" | null } {
  const chapter = chapterForScene(caseItem, scene.id);
  if (!chapter) return { locked: true, reason: "chapter" };
  if (chapter.chapterNo > 1) {
    const previousChapter = caseItem.chapters[chapter.chapterNo - 2];
    const previousDone = previousChapter
      ? previousChapter.scenes.every((item) => completed.has(item.id))
      : false;
    if (!previousDone) return { locked: true, reason: "chapter" };
  }
  const index = chapter.scenes.findIndex((item) => item.id === scene.id);
  if (index > 0 && !completed.has(chapter.scenes[index - 1].id)) {
    return { locked: true, reason: "scene" };
  }
  return { locked: false, reason: null };
}

function sceneDto(
  caseItem: JejakCase,
  scene: JejakScene,
  chapter: NonNullable<ReturnType<typeof chapterForScene>>,
  completed: Set<string>,
): JejakSceneDto {
  const next = nextSceneInCase(caseItem, scene.id);
  const previous = previousSceneInCase(caseItem, scene.id);
  return {
    id: scene.id,
    slug: scene.slug,
    chapterId: chapter.id,
    chapterSlug: chapter.slug,
    chapterTitle: chapter.title,
    chapterTitleEn: chapter.titleEn,
    chapterNativeTitle: chapter.nativeTitle,
    chapterNo: chapter.chapterNo,
    sceneNo: scene.sceneNo,
    title: scene.title,
    titleEn: scene.titleEn,
    nativeTitle: scene.nativeTitle,
    setting: scene.setting,
    settingEn: scene.settingEn,
    settingJa: scene.settingJa,
    estimatedMinutes: scene.estimatedMinutes,
    hook: scene.hook,
    hookEn: scene.hookEn,
    hookJa: scene.hookJa,
    languageCode: caseItem.languageCode,
    tier: caseItem.tier,
    level: caseItem.level,
    caseId: caseItem.id,
    caseSlug: caseItem.slug,
    caseTitle: caseItem.title,
    caseTitleEn: caseItem.titleTranslation.en,
    caseNativeTitle: caseItem.nativeTitle,
    palette: caseItem.palette,
    contentWarning: caseItem.contentWarning,
    lines: scene.lines.map((line) => ({
      id: line.id,
      speaker: line.speaker,
      text: line.text,
      reading: line.reading ?? null,
      romanization: line.romanization ?? null,
      translation: line.translation,
    })),
    exercises: scene.exercises.map(sanitizeExercise),
    vocabulary: caseItem.vocabulary.map((item) => ({
      term: item.term,
      reading: item.reading,
      romanization: item.romanization,
      gloss: item.gloss,
    })),
    completed: completed.has(scene.id),
    totalScenes: allJejakScenes(caseItem).length,
    nextScene: next
      ? { id: next.scene.id, slug: next.scene.slug, title: next.scene.title }
      : null,
    previousScene: previous
      ? { id: previous.scene.id, slug: previous.scene.slug, title: previous.scene.title }
      : null,
  };
}

export const getJejakCaseProgress = cache(async function getJejakCaseProgress(
  userId: string,
  caseItem: JejakCase,
): Promise<JejakCaseDto> {
  const [sceneRows, progress] = await Promise.all([
    completedSceneRows(userId, caseItem),
    prisma
      ? prisma.lessonProgress.findUnique({
          where: { userId_lessonId: { userId, lessonId: caseItem.id } },
        })
      : Promise.resolve(null),
  ]);
  const completed = completedSet(sceneRows);
  const resume = safeResumeState(progress?.resumeState ?? null);
  const correctDeduction =
    resume.deduction && resume.deduction.correct ? resume.deduction : null;
  const stars = correctDeduction?.stars ?? 0;
  const completedScenes = completed.size;
  const totalScenes = allJejakScenes(caseItem).length;

  const chapters = caseItem.chapters.map((chapter) => {
    const chapterCompleted = chapter.scenes.filter((scene) => completed.has(scene.id))
      .length;
    const previousChapter = caseItem.chapters[chapter.chapterNo - 2];
    const chapterLocked =
      chapter.chapterNo > 1 &&
      (!previousChapter ||
        previousChapter.scenes.some((scene) => !completed.has(scene.id)));
    return {
      id: chapter.id,
      slug: chapter.slug,
      chapterNo: chapter.chapterNo,
      title: chapter.title,
      titleEn: chapter.titleEn,
      nativeTitle: chapter.nativeTitle,
      summary: chapter.summary,
      summaryEn: chapter.summaryEn,
      summaryJa: chapter.summaryJa,
      completed: chapterCompleted,
      total: chapter.scenes.length,
      locked: chapterLocked,
      scenes: chapter.scenes.map((scene) => {
        const index = chapter.scenes.findIndex((item) => item.id === scene.id);
        const sceneLocked =
          chapterLocked ||
          (index > 0 && !completed.has(chapter.scenes[index - 1].id));
        return {
          id: scene.id,
          slug: scene.slug,
          sceneNo: scene.sceneNo,
          title: scene.title,
          titleEn: scene.titleEn,
          nativeTitle: scene.nativeTitle,
          estimatedMinutes: scene.estimatedMinutes,
          completed: completed.has(scene.id),
          locked: sceneLocked,
        };
      }),
    };
  });

  const next = allJejakScenes(caseItem).find((scene) => {
    const state = lockState(caseItem, scene, completed);
    return !state.locked && !completed.has(scene.id);
  });
  const nextChapter = next ? chapterForScene(caseItem, next.id) : null;

  return {
    id: caseItem.id,
    slug: caseItem.slug,
    languageCode: caseItem.languageCode,
    framework: caseItem.framework,
    level: caseItem.level,
    tier: caseItem.tier,
    title: caseItem.title,
    nativeTitle: caseItem.nativeTitle,
    titleTranslation: caseItem.titleTranslation,
    logline: caseItem.logline,
    loglineEn: caseItem.loglineEn,
    loglineJa: caseItem.loglineJa,
    setting: caseItem.setting,
    settingEn: caseItem.settingEn,
    settingJa: caseItem.settingJa,
    palette: caseItem.palette,
    contentWarning: caseItem.contentWarning,
    estimatedMinutes: caseItem.estimatedMinutes,
    status: caseItem.status,
    chapters,
    evidence: caseItem.evidence.map((item) => ({
      id: item.id,
      title: item.title,
      titleEn: item.titleEn,
      titleJa: item.titleJa,
      body: item.body,
      sceneId: item.sceneId,
      collected: completed.has(item.sceneId),
    })),
    cultureNotes: caseItem.cultureNotes,
    deductionOptions: caseItem.deduction.options.map((option) => ({
      id: option.id,
      text: option.text,
    })),
    completed: Boolean(correctDeduction),
    stars,
    collectedClues: allJejakScenes(caseItem)
      .filter((scene) => completed.has(scene.id))
      .map((scene) => scene.clue),
    nextScene: next
      ? {
          id: next.id,
          slug: next.slug,
          title: next.title,
          chapterSlug: nextChapter?.slug ?? "bab-1",
        }
      : null,
    totalScenes,
    completedScenes,
    progressPercent:
      totalScenes === 0 ? 0 : Math.round((completedScenes / totalScenes) * 100),
  };
});

export async function getJejakSceneForLearner(input: {
  userId: string;
  caseItem: JejakCase;
  sceneId: string;
}): Promise<JejakSceneAccess> {
  const found = findJejakScene(input.caseItem.id, input.sceneId);
  if (!found) {
    return {
      locked: true,
      lockReason: "scene",
      scene: null,
      case: null,
      chapterId: null,
      nextScene: null,
      previousScene: null,
    };
  }
  const [rows] = await Promise.all([completedSceneRows(input.userId, input.caseItem)]);
  const completed = completedSet(rows);
  const state = lockState(input.caseItem, found.scene, completed);
  if (state.locked) {
    return {
      locked: true,
      lockReason: state.reason,
      scene: null,
      case: input.caseItem,
      chapterId: found.chapter.id,
      nextScene: null,
      previousScene: null,
    };
  }
  return {
    locked: false,
    lockReason: null,
    scene: sceneDto(
      input.caseItem,
      found.scene,
      found.chapter,
      completed,
    ),
    case: input.caseItem,
    chapterId: found.chapter.id,
    nextScene: (() => {
      const next = nextSceneInCase(input.caseItem, found.scene.id);
      return next
        ? { id: next.scene.id, slug: next.scene.slug, title: next.scene.title }
        : null;
    })(),
    previousScene: (() => {
      const previous = previousSceneInCase(input.caseItem, found.scene.id);
      return previous
        ? {
            id: previous.scene.id,
            slug: previous.scene.slug,
            title: previous.scene.title,
          }
        : null;
    })(),
  };
}

export async function getJejakHub(input: {
  userId: string;
  language: string;
  timezone: string;
  goalMinutes: number;
}): Promise<JejakHubData> {
  const caseItem = findJejakCaseForLanguage(input.language);
  const [hearts, quests, stats, activity, archive, progress] = await Promise.all([
    getJejakHearts(input.userId),
    getJejakQuests(input.userId, input.timezone),
    prisma
      ? prisma.userStats.findUnique({ where: { userId: input.userId } })
      : Promise.resolve(null),
    prisma
      ? prisma.dailyActivity.findUnique({
          where: {
            userId_date: {
              userId: input.userId,
              date: activityDate(input.timezone),
            },
          },
        })
      : Promise.resolve(null),
    getJejakArchive(input.userId),
    caseItem
      ? getJejakCaseProgress(input.userId, caseItem)
      : Promise.resolve(null),
  ]);

  return {
    language: input.language,
    case: progress,
    hearts,
    stats: {
      streak: stats?.streakCurrent ?? 0,
      xpTotal: stats?.xpTotal ?? 0,
      level: stats?.level ?? 1,
      minutesToday: activity?.minutes ?? 0,
      goalMinutes: input.goalMinutes,
    },
    quests,
    archive: {
      completedCases: archive.completedCases,
      stars: archive.stars,
      clues: archive.clues,
    },
    availability: listAvailability(),
  };
}

function listAvailability(): Array<{ code: string; label: string; available: boolean }> {
  return [
    { code: "ja", label: "日本語", available: true },
    { code: "en", label: "English", available: false },
    { code: "id", label: "Bahasa Indonesia", available: false },
    { code: "zh", label: "中文", available: false },
    { code: "ko", label: "한국어", available: false },
    { code: "es", label: "Español", available: false },
    { code: "fr", label: "Français", available: false },
    { code: "de", label: "Deutsch", available: false },
    { code: "pt", label: "Português", available: false },
    { code: "it", label: "Italiano", available: false },
    { code: "nl", label: "Nederlands", available: false },
    { code: "hi", label: "हिन्दी", available: false },
    { code: "ar", label: "العربية", available: false },
  ];
}

export async function getJejakQuests(
  userId: string,
  timezone: string,
): Promise<JejakQuest[]> {
  if (!prisma) return [];
  const todayKey = dateKeyInTimezone(new Date(), timezone);
  const start = new Date(`${todayKey}T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  const [sceneCount, correctCount, reviewCount, claims] = await Promise.all([
    prisma.storySceneProgress.count({
      where: {
        userId,
        worldId: { startsWith: JEJAK_WORLD_PREFIX },
        status: "completed",
        completedAt: { gte: start, lt: end },
      },
    }),
    prisma.exerciseAttempt.count({
      where: {
        userId,
        lessonId: { startsWith: JEJAK_LESSON_PREFIX },
        isCorrect: true,
        createdAt: { gte: start, lt: end },
      },
    }),
    prisma.spacedReviewItem.count({
      where: {
        userId,
        lastReviewedAt: { gte: start, lt: end },
      },
    }),
    prisma.xpEvent.findMany({
      where: {
        userId,
        idempotencyKey: { startsWith: `jejak-quest:${todayKey}:` },
      },
      select: { idempotencyKey: true },
    }),
  ]);

  const claimed = new Set(claims.map((claim) => claim.idempotencyKey));
  return [
    {
      key: "scene" as const,
      current: Math.min(1, sceneCount),
      target: 1,
      done: sceneCount >= 1,
      claimed: claimed.has(`jejak-quest:${todayKey}:scene`),
      rewardXp: 20,
    },
    {
      key: "correct" as const,
      current: Math.min(8, correctCount),
      target: 8,
      done: correctCount >= 8,
      claimed: claimed.has(`jejak-quest:${todayKey}:correct`),
      rewardXp: 20,
    },
    {
      key: "review" as const,
      current: Math.min(5, reviewCount),
      target: 5,
      done: reviewCount >= 5,
      claimed: claimed.has(`jejak-quest:${todayKey}:review`),
      rewardXp: 15,
    },
  ];
}

export async function claimJejakQuest(input: {
  userId: string;
  timezone: string;
  key: JejakQuestKey;
}): Promise<{ claimed: boolean; xpAwarded: number; quest: JejakQuest | null } | null> {
  if (!prisma) return null;
  const quests = await getJejakQuests(input.userId, input.timezone);
  const quest = quests.find((item) => item.key === input.key);
  if (!quest || !quest.done) return { claimed: false, xpAwarded: 0, quest: quest ?? null };
  if (quest.claimed) return { claimed: true, xpAwarded: 0, quest };
  const todayKey = dateKeyInTimezone(new Date(), input.timezone);
  const result = await prisma.$transaction(async (tx) => {
    const xp = await awardXp(tx, {
      userId: input.userId,
      amount: quest.rewardXp,
      sourceType: "jejak_quest",
      sourceId: input.key,
      idempotencyKey: `jejak-quest:${todayKey}:${input.key}`,
      timezone: input.timezone,
    });
    return xp;
  });
  return {
    claimed: result.awarded > 0 || result.alreadyAwarded,
    xpAwarded: result.awarded,
    quest: { ...quest, claimed: true },
  };
}

export async function getJejakArchive(userId: string): Promise<{
  completedCases: number;
  stars: number;
  clues: number;
  cases: Array<{
    id: string;
    slug: string;
    languageCode: string;
    title: string;
    titleTranslation: JejakCase["titleTranslation"];
    nativeTitle: string;
    stars: number;
    completedAt: string | null;
    clues: number;
  }>;
}> {
  if (!prisma) return { completedCases: 0, stars: 0, clues: 0, cases: [] };
  const rows = await prisma.lessonProgress.findMany({
    where: {
      userId,
      lessonId: { startsWith: JEJAK_LESSON_PREFIX },
      status: "completed",
    },
    orderBy: { completedAt: "desc" },
  });
  const cases = rows
    .map((row) => {
      const caseItem = findJejakCaseById(row.lessonId);
      if (!caseItem) return null;
      const resume = safeResumeState(row.resumeState);
      const deduction = resume.deduction;
      if (!deduction?.correct) return null;
      return {
        id: caseItem.id,
        slug: caseItem.slug,
        languageCode: caseItem.languageCode,
        title: caseItem.title,
        titleTranslation: caseItem.titleTranslation,
        nativeTitle: caseItem.nativeTitle,
        stars: deduction.stars,
        completedAt: row.completedAt?.toISOString() ?? null,
        clues: caseItem.chapters.reduce((count, chapter) => count + chapter.scenes.length, 0),
      };
    })
    .filter(Boolean) as Array<{
    id: string;
    slug: string;
    languageCode: string;
    title: string;
    titleTranslation: JejakCase["titleTranslation"];
    nativeTitle: string;
    stars: number;
    completedAt: string | null;
    clues: number;
  }>;
  return {
    completedCases: cases.length,
    stars: cases.reduce((sum, item) => sum + item.stars, 0),
    clues: cases.reduce((sum, item) => sum + item.clues, 0),
    cases,
  };
}

export async function saveJejakSceneProgress(input: {
  userId: string;
  timezone: string;
  caseId: string;
  sceneId: string;
  clientEventId: string;
  status: "in_progress" | "completed";
  minutes?: number;
}): Promise<JejakSceneResult | { error: "NOT_FOUND" | "LOCKED" }> {
  if (!prisma) return { error: "NOT_FOUND" };
  const caseItem = findJejakCaseById(input.caseId);
  if (!caseItem) return { error: "NOT_FOUND" };
  const found = findJejakScene(input.caseId, input.sceneId);
  if (!found) return { error: "NOT_FOUND" };

  const rows = await completedSceneRows(input.userId, caseItem);
  const completed = completedSet(rows);
  const lock = lockState(caseItem, found.scene, completed);
  if (lock.locked) return { error: "LOCKED" };

  const minutes = clampMinutes(input.minutes);
  const existing = await prisma.storySceneProgress.findUnique({
    where: { userId_sceneId: { userId: input.userId, sceneId: input.sceneId } },
  });
  const wasCompleted = existing?.status === "completed";
  const now = new Date();
  const next = nextSceneInCase(caseItem, found.scene.id);
  const chapter = found.chapter;
  const chapterScenes = chapter.scenes.map((scene) => scene.id);
  const existingCaseProgress = await prisma.lessonProgress.findUnique({
    where: { userId_lessonId: { userId: input.userId, lessonId: caseItem.id } },
  });
  const resume = safeResumeState(existingCaseProgress?.resumeState ?? null);

  return prisma.$transaction(async (tx) => {
    const heartsBefore = await regenHeartsInTransaction(tx, input.userId);
    const today = activityDate(input.timezone);

    await tx.storySceneProgress.upsert({
      where: { userId_sceneId: { userId: input.userId, sceneId: input.sceneId } },
      update: {
        status:
          input.status === "completed" || wasCompleted ? "completed" : "in_progress",
        minutes: Math.max(existing?.minutes ?? 0, minutes),
        completedAt:
          input.status === "completed"
            ? existing?.completedAt ?? now
            : existing?.completedAt ?? null,
        worldId: `${JEJAK_WORLD_PREFIX}${caseItem.languageCode}`,
        languageCode: caseItem.languageCode,
      },
      create: {
        userId: input.userId,
        sceneId: input.sceneId,
        worldId: `${JEJAK_WORLD_PREFIX}${caseItem.languageCode}`,
        languageCode: caseItem.languageCode,
        status: input.status,
        minutes,
        completedAt: input.status === "completed" ? now : null,
      },
    });

    await tx.lessonProgress.upsert({
      where: { userId_lessonId: { userId: input.userId, lessonId: caseItem.id } },
      update: {
        status:
          existingCaseProgress?.status === "completed" ? "completed" : "in_progress",
        languageCode: caseItem.languageCode,
        currentExerciseIndex: Math.max(0, found.scene.sceneNo - 1),
        lastQuestionId: input.sceneId,
        resumeState: {
          ...resume,
          currentSceneId: next?.scene.id ?? input.sceneId,
        } as Prisma.InputJsonValue,
      },
      create: {
        userId: input.userId,
        lessonId: caseItem.id,
        status: "in_progress",
        languageCode: caseItem.languageCode,
        currentExerciseIndex: Math.max(0, found.scene.sceneNo - 1),
        lastQuestionId: input.sceneId,
        resumeState: {
          currentSceneId: next?.scene.id ?? input.sceneId,
        } as Prisma.InputJsonValue,
      },
    });

    let xpEarned = 0;
    let chapterXp = 0;
    let chapterCompleted = false;
    let caseCompleted = false;

    if (input.status === "completed" && !wasCompleted) {
      if (heartsBefore > 0) {
        const xp = await awardXp(tx, {
          userId: input.userId,
          amount: JEJAK_SCENE_XP,
          sourceType: "jejak_scene",
          sourceId: input.sceneId,
          idempotencyKey: `jejak-scene:${input.sceneId}`,
          timezone: input.timezone,
        });
        xpEarned += xp.awarded;
      }
      await touchStreak(tx, input.userId, input.timezone);
      await tx.dailyActivity.upsert({
        where: { userId_date: { userId: input.userId, date: today } },
        update: {
          minutes: { increment: minutes },
          lessonsCompleted: { increment: 1 },
        },
        create: {
          userId: input.userId,
          date: today,
          minutes,
          xp: xpEarned,
          lessonsCompleted: 1,
        },
      });
      await tx.languageDailyActivity.upsert({
        where: {
          userId_languageCode_date: {
            userId: input.userId,
            languageCode: caseItem.languageCode,
            date: today,
          },
        },
        update: {
          minutes: { increment: minutes },
          lessonsCompleted: { increment: 1 },
        },
        create: {
          userId: input.userId,
          languageCode: caseItem.languageCode,
          date: today,
          minutes,
          xp: xpEarned,
          lessonsCompleted: 1,
        },
      });
      await tx.userLanguageStats.upsert({
        where: {
          userId_languageCode: {
            userId: input.userId,
            languageCode: caseItem.languageCode,
          },
        },
        update: {
          minutesTotal: { increment: minutes },
          lessonsCompleted: { increment: 1 },
          lastActivityAt: now,
        },
        create: {
          userId: input.userId,
          languageCode: caseItem.languageCode,
          minutesTotal: minutes,
          lessonsCompleted: 1,
          lastActivityAt: now,
        },
      });

      const chapterCompletedCount = await tx.storySceneProgress.count({
        where: {
          userId: input.userId,
          sceneId: { in: chapterScenes },
          status: "completed",
        },
      });
      chapterCompleted = chapterCompletedCount >= chapterScenes.length;
      if (chapterCompleted && heartsBefore > 0) {
        const xp = await awardXp(tx, {
          userId: input.userId,
          amount: JEJAK_CHAPTER_XP,
          sourceType: "jejak_chapter",
          sourceId: chapter.id,
          idempotencyKey: `jejak-chapter:${chapter.id}`,
          timezone: input.timezone,
        });
        chapterXp = xp.awarded;
        xpEarned += xp.awarded;
      }

      const allCompleted = await tx.storySceneProgress.count({
        where: {
          userId: input.userId,
          sceneId: { in: allJejakScenes(caseItem).map((scene) => scene.id) },
          status: "completed",
        },
      });
      caseCompleted = allCompleted >= allJejakScenes(caseItem).length;
    }

    const stats = await tx.userStats.findUnique({ where: { userId: input.userId } });
    return {
      sceneId: input.sceneId,
      xpEarned,
      chapterXp,
      streakDays: stats?.streakCurrent ?? 0,
      hearts: stats?.hearts ?? heartsBefore,
      nextScene: next
        ? { id: next.scene.id, slug: next.scene.slug, title: next.scene.title }
        : null,
      chapterCompleted,
      caseCompleted,
      clue: {
        id: found.scene.clue.id,
        title: found.scene.clue.title,
        titleEn: found.scene.clue.titleEn,
        titleJa: found.scene.clue.titleJa,
        body: {
          id: found.scene.clue.body.id,
          en: found.scene.clue.body.en,
          ja: found.scene.clue.body.ja ?? "",
        },
      },
    };
  }, { maxWait: 5_000, timeout: 15_000 });
}

export async function saveJejakAttempt(input: {
  userId: string;
  timezone: string;
  caseId: string;
  sceneId: string;
  exerciseId: string;
  clientAttemptId: string;
  answer: { choiceId?: string; order?: string[] };
  timeSpentMs?: number;
  explanationLocale: string;
}): Promise<
  | {
      correct: boolean;
      correctAnswer: string;
      explanation: string;
      xpAwarded: number;
      hearts: number;
      calmMode: boolean;
      idempotent: boolean;
    }
  | { error: "NOT_FOUND" | "LOCKED" }
> {
  if (!prisma) return { error: "NOT_FOUND" };
  const caseItem = findJejakCaseById(input.caseId);
  if (!caseItem) return { error: "NOT_FOUND" };
  const found = findJejakScene(input.caseId, input.sceneId);
  if (!found) return { error: "NOT_FOUND" };
  const sceneRows = await completedSceneRows(input.userId, caseItem);
  if (lockState(caseItem, found.scene, completedSet(sceneRows)).locked) {
    return { error: "LOCKED" };
  }
  const exercise = found.scene.exercises.find((item) => item.id === input.exerciseId);
  if (!exercise) return { error: "NOT_FOUND" };

  const previous = await prisma.exerciseAttempt.findUnique({
    where: {
      userId_clientAttemptId: {
        userId: input.userId,
        clientAttemptId: input.clientAttemptId,
      },
    },
  });
  const explanation = pickLocalizedText(exercise.explanation, input.explanationLocale);
  const answerText = correctAnswerText(exercise);
  if (previous) {
    const hearts = await readHearts(input.userId);
    return {
      correct: previous.isCorrect,
      correctAnswer: answerText,
      explanation,
      xpAwarded: previous.xpAwarded,
      hearts: hearts.hearts,
      calmMode: false,
      idempotent: true,
    };
  }

  const correct =
    exercise.type === "ordering"
      ? isOrderingCorrect(exercise, input.answer.order)
      : Boolean(input.answer.choiceId) && input.answer.choiceId === exercise.answerId;
  const priorAttempts = await prisma.exerciseAttempt.count({
    where: { userId: input.userId, exerciseId: exercise.id },
  });

  return prisma.$transaction(async (tx) => {
    const heartsBefore = await regenHeartsInTransaction(tx, input.userId);
    const calmMode = heartsBefore <= 0;
    let heartsAfter = heartsBefore;
    if (!correct && heartsBefore > 0) {
      heartsAfter = heartsBefore - 1;
      await tx.userStats.update({
        where: { userId: input.userId },
        data: { hearts: heartsAfter, heartsUpdatedAt: new Date() },
      });
    }

    let xpAwarded = 0;
    if (correct && !calmMode) {
      const xp = await awardXp(tx, {
        userId: input.userId,
        amount: priorAttempts === 0 ? 10 : 2,
        sourceType: "jejak_attempt",
        sourceId: exercise.id,
        idempotencyKey: `jejak-attempt:${input.clientAttemptId}`,
        timezone: input.timezone,
      });
      xpAwarded = xp.awarded;
    }

    await tx.exerciseAttempt.create({
      data: {
        clientAttemptId: input.clientAttemptId,
        userId: input.userId,
        exerciseId: exercise.id,
        lessonId: caseItem.id,
        answer: input.answer as Prisma.InputJsonValue,
        isCorrect: correct,
        score: correct ? 100 : 0,
        timeSpentMs: Math.max(0, Math.min(30 * 60 * 1000, input.timeSpentMs ?? 0)),
        attemptNumber: priorAttempts + 1,
        xpAwarded,
        languageCode: caseItem.languageCode,
        questionType: exercise.type,
        questionVersion: 1,
      },
    });

    await tx.lessonProgress.upsert({
      where: { userId_lessonId: { userId: input.userId, lessonId: caseItem.id } },
      update: {
        status: "in_progress",
        attemptCount: { increment: 1 },
        lastQuestionId: exercise.id,
        languageCode: caseItem.languageCode,
      },
      create: {
        userId: input.userId,
        lessonId: caseItem.id,
        status: "in_progress",
        attemptCount: 1,
        lastQuestionId: exercise.id,
        languageCode: caseItem.languageCode,
      },
    });

    await touchStreak(tx, input.userId, input.timezone);
    return {
      correct,
      correctAnswer: answerText,
      explanation,
      xpAwarded,
      hearts: heartsAfter,
      calmMode,
      idempotent: false,
    };
  }, { maxWait: 5_000, timeout: 15_000 });
}

export async function submitJejakDeduction(input: {
  userId: string;
  timezone: string;
  caseId: string;
  optionId: string;
  evidenceIds: string[];
  timeline: string[];
  explanationLocale: string;
}): Promise<
  | {
      correct: boolean;
      stars: number;
      explanation: string;
      xpEarned: number;
      caseCompleted: boolean;
      idempotent: boolean;
    }
  | { error: "NOT_FOUND" | "LOCKED" | "ALREADY_COMPLETED" }
> {
  if (!prisma) return { error: "NOT_FOUND" };
  const caseItem = findJejakCaseById(input.caseId);
  if (!caseItem) return { error: "NOT_FOUND" };
  const rows = await completedSceneRows(input.userId, caseItem);
  const completed = completedSet(rows);
  if (completed.size < allJejakScenes(caseItem).length) {
    return { error: "LOCKED" };
  }
  const existing = await prisma.lessonProgress.findUnique({
    where: { userId_lessonId: { userId: input.userId, lessonId: caseItem.id } },
  });
  const resume = safeResumeState(existing?.resumeState ?? null);
  if (resume.deduction?.correct) {
    return {
      correct: true,
      stars: resume.deduction.stars,
      explanation: pickLocalizedText(caseItem.deduction.explanation, input.explanationLocale),
      xpEarned: 0,
      caseCompleted: true,
      idempotent: true,
    };
  }

  const correct = input.optionId === caseItem.deduction.answerId;
  const evidenceCorrect =
    caseItem.deduction.keyEvidenceIds.length === input.evidenceIds.length &&
    caseItem.deduction.keyEvidenceIds.every((id) => input.evidenceIds.includes(id));
  const timelineCorrect =
    caseItem.deduction.timeline.length === input.timeline.length &&
    caseItem.deduction.timeline.every((id, index) => id === input.timeline[index]);
  const stars = correct ? 1 + (evidenceCorrect ? 1 : 0) + (timelineCorrect ? 1 : 0) : 0;

  if (!correct) {
    return {
      correct: false,
      stars: 0,
      explanation: pickLocalizedText(caseItem.deduction.explanation, input.explanationLocale),
      xpEarned: 0,
      caseCompleted: false,
      idempotent: false,
    };
  }

  const result = await prisma.$transaction(async (tx) => {
    const hearts = await regenHeartsInTransaction(tx, input.userId);
    const today = activityDate(input.timezone);
    const accuracyRows = await tx.exerciseAttempt.findMany({
      where: { userId: input.userId, lessonId: caseItem.id },
      select: { isCorrect: true },
    });
    const accuracy =
      accuracyRows.length === 0
        ? 0
        : Math.round(
            (accuracyRows.filter((row) => row.isCorrect).length / accuracyRows.length) *
              100,
          );
    let xpEarned = 0;
    if (hearts > 0) {
      const caseXp = await awardXp(tx, {
        userId: input.userId,
        amount: JEJAK_CASE_XP,
        sourceType: "jejak_case",
        sourceId: caseItem.id,
        idempotencyKey: `jejak-case:${caseItem.id}`,
        timezone: input.timezone,
      });
      const deductionXp = await awardXp(tx, {
        userId: input.userId,
        amount: JEJAK_DEDUCTION_XP,
        sourceType: "jejak_deduction",
        sourceId: caseItem.id,
        idempotencyKey: `jejak-deduction:${caseItem.id}`,
        timezone: input.timezone,
      });
      xpEarned = caseXp.awarded + deductionXp.awarded;
    }
    await tx.lessonProgress.upsert({
      where: { userId_lessonId: { userId: input.userId, lessonId: caseItem.id } },
      update: {
        status: "completed",
        bestAccuracy: accuracy,
        completedAt: existing?.completedAt ?? new Date(),
        languageCode: caseItem.languageCode,
        resumeState: {
          ...resume,
          deduction: {
            optionId: input.optionId,
            evidenceIds: input.evidenceIds,
            timeline: input.timeline,
            correct: true,
            stars,
            submittedAt: new Date().toISOString(),
          },
        } as Prisma.InputJsonValue,
      },
      create: {
        userId: input.userId,
        lessonId: caseItem.id,
        status: "completed",
        bestAccuracy: accuracy,
        completedAt: new Date(),
        languageCode: caseItem.languageCode,
        resumeState: {
          deduction: {
            optionId: input.optionId,
            evidenceIds: input.evidenceIds,
            timeline: input.timeline,
            correct: true,
            stars,
            submittedAt: new Date().toISOString(),
          },
        } as Prisma.InputJsonValue,
      },
    });
    await tx.dailyActivity.upsert({
      where: { userId_date: { userId: input.userId, date: today } },
      update: { lessonsCompleted: { increment: 1 }, xp: { increment: xpEarned } },
      create: {
        userId: input.userId,
        date: today,
        lessonsCompleted: 1,
        xp: xpEarned,
      },
    });
    await touchStreak(tx, input.userId, input.timezone);
    return { xpEarned };
  }, { maxWait: 5_000, timeout: 15_000 });

  return {
    correct: true,
    stars,
    explanation: pickLocalizedText(caseItem.deduction.explanation, input.explanationLocale),
    xpEarned: result.xpEarned,
    caseCompleted: true,
    idempotent: false,
  };
}
