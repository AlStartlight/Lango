import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

export interface StorySceneProgressRow {
  sceneId: string;
  status: string;
}

export interface StoryProgressPointer {
  worldId: string;
  currentSceneId: string | null;
  currentEpisodeId: string | null;
}

export interface StoryLearnerState {
  rows: StorySceneProgressRow[];
  pointer: StoryProgressPointer | null;
}

/**
 * One progress read per user/language per request.
 *
 * Catalog, world detail, episode journey, and the reader are often rendered
 * together. They all need the same scene rows and progress pointer, so React
 * `cache` collapses them into one pair of database round trips instead of
 * each loader issuing its own.
 */
export const getStoryLearnerState = cache(async function getStoryLearnerState(
  userId: string,
  language: string,
): Promise<StoryLearnerState> {
  if (!prisma) return { rows: [], pointer: null };

  const [rows, pointer] = await Promise.all([
    prisma.storySceneProgress.findMany({
      where: { userId, languageCode: language },
      select: { sceneId: true, status: true },
    }),
    prisma.storyProgress.findFirst({
      where: { userId, languageCode: language },
      select: { worldId: true, currentSceneId: true, currentEpisodeId: true },
    }),
  ]);

  return { rows, pointer };
});
