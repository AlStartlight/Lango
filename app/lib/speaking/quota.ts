import "server-only";

import { prisma as prismaClient } from "@/lib/prisma";
import { getDailyTtsChars, getSpeakingLimits } from "./config";
import type { SpeakingUsage } from "./types";

/**
 * Rolling 24-hour quota. Rolling (not calendar-day) keeps the rule timezone-free
 * and easy to test, which matters because the learner can change their UI
 * locale without changing their spending window.
 */

const WINDOW_MS = 24 * 60 * 60 * 1000;

function getDb() {
  if (!prismaClient) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return prismaClient;
}

export function windowStart(now = new Date()): Date {
  return new Date(now.getTime() - WINDOW_MS);
}

export async function getSpeakingUsage(
  userId: string,
  now = new Date(),
): Promise<SpeakingUsage> {
  const db = getDb();
  const since = windowStart(now);

  const [sessions, aggregate, tts] = await Promise.all([
    db.tutorSession.count({
      where: { userId, createdAt: { gte: since }, deletedAt: null },
    }),
    db.tutorSession.aggregate({
      where: { userId, createdAt: { gte: since }, deletedAt: null },
      _sum: { turnCount: true },
      _min: { createdAt: true },
    }),
    db.tutorMessage.aggregate({
      where: {
        role: "assistant",
        ttsChars: { not: null },
        session: { userId, createdAt: { gte: since }, deletedAt: null },
      },
      _sum: { ttsChars: true },
    }),
  ]);

  const oldest = aggregate._min.createdAt ?? now;

  return {
    sessions,
    turns: aggregate._sum.turnCount ?? 0,
    ttsChars: tts._sum.ttsChars ?? 0,
    resetAt: new Date(oldest.getTime() + WINDOW_MS).toISOString(),
  };
}

export type QuotaScope = "session" | "turn" | "tts";

export interface QuotaDecision {
  allowed: boolean;
  scope?: QuotaScope;
  usage: SpeakingUsage;
}

export async function checkSessionQuota(
  userId: string,
): Promise<QuotaDecision> {
  const limits = getSpeakingLimits();
  const usage = await getSpeakingUsage(userId);

  if (usage.sessions >= limits.sessionsPer24h) {
    return { allowed: false, scope: "session", usage };
  }
  if (usage.turns >= limits.turnsPer24h) {
    return { allowed: false, scope: "turn", usage };
  }
  return { allowed: true, usage };
}

export async function checkTurnQuota(userId: string): Promise<QuotaDecision> {
  const limits = getSpeakingLimits();
  const usage = await getSpeakingUsage(userId);
  if (usage.turns >= limits.turnsPer24h) {
    return { allowed: false, scope: "turn", usage };
  }
  return { allowed: true, usage };
}

/**
 * TTS quota is only consumed by the optional DeepSeek voice. Browser TTS never
 * touches this counter because it costs nothing.
 */
export async function checkTtsQuota(
  userId: string,
  requestedChars: number,
): Promise<QuotaDecision> {
  const usage = await getSpeakingUsage(userId);
  if (usage.ttsChars + requestedChars > getDailyTtsChars()) {
    return { allowed: false, scope: "tts", usage };
  }
  return { allowed: true, usage };
}
