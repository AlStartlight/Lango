import "server-only";

import { prisma as prismaClient } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import {
  awardXp,
  dateKeyInTimezone,
  touchStreak,
} from "@/lib/learning/progress";
import { getHistoryTurns } from "./config";
import { getSpeakingScenario } from "./scenarios";
import {
  type SpeakingCoach,
  type SpeakingMessageDto,
  type SpeakingMessageStatus,
  type SpeakingScenarioId,
  type SpeakingSessionDto,
  type SpeakingStatus,
  type SpeakingSummary,
} from "./types";

/**
 * Persistence for Ruang Bicara. Reuses `TutorSession` / `TutorMessage`; no audio
 * column exists, and the transcript is the only content stored.
 */

function getDb() {
  if (!prismaClient) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return prismaClient;
}

function asJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function parseCoach(value: unknown): SpeakingCoach | null {
  if (!value || typeof value !== "object") return null;
  const coach = value as SpeakingCoach;
  if (typeof coach.level !== "string") return null;
  return coach;
}

function parseSummary(value: unknown): SpeakingSummary | null {
  if (!value || typeof value !== "object") return null;
  const summary = value as SpeakingSummary;
  if (typeof summary.headline !== "string") return null;
  return summary;
}

type TutorMessageRow = {
  id: string;
  role: string;
  text: string;
  translation: string | null;
  reading: string | null;
  coach: unknown;
  status: string;
  audioMs: number | null;
  createdAt: Date;
};

export function toMessageDto(row: TutorMessageRow): SpeakingMessageDto {
  return {
    id: row.id,
    role: row.role === "user" ? "user" : "assistant",
    text: row.text,
    translation: row.translation,
    reading: row.reading,
    coach: parseCoach(row.coach),
    status: row.status as SpeakingMessageStatus,
    audioMs: row.audioMs,
    createdAt: row.createdAt.toISOString(),
  };
}

type TutorSessionRow = {
  id: string;
  scenarioId: string | null;
  language: string;
  locale: string;
  level: string | null;
  status: string;
  turnCount: number;
  durationMs: number;
  xpAwarded: number;
  tutorName: string;
  createdAt: Date;
  endedAt: Date | null;
  lastTurnAt: Date | null;
};

export function toSessionDto(row: TutorSessionRow): SpeakingSessionDto {
  return {
    id: row.id,
    scenarioId: (row.scenarioId ?? "free") as SpeakingScenarioId,
    language: row.language,
    locale: row.locale,
    level: row.level,
    status: row.status as SpeakingStatus,
    turnCount: row.turnCount,
    durationMs: row.durationMs,
    xpAwarded: row.xpAwarded,
    tutorName: row.tutorName,
    startedAt: row.createdAt.toISOString(),
    endedAt: row.endedAt?.toISOString() ?? null,
  };
}

export async function createSpeakingSession(input: {
  userId: string;
  scenarioId: SpeakingScenarioId;
  language: string;
  locale: string;
  level: string | null;
}): Promise<TutorSessionRow> {
  const scenario = getSpeakingScenario(input.scenarioId, input.language);
  return getDb().tutorSession.create({
    data: {
      userId: input.userId,
      // Machine id; the UI localises it through speaking-copy.
      title: scenario.id,
      language: input.language,
      tutorName: scenario.aiRole,
      mode: scenario.mode,
      scenarioId: scenario.id,
      level: input.level,
      locale: input.locale,
      status: "active",
    },
    select: {
      id: true,
      scenarioId: true,
      language: true,
      locale: true,
      level: true,
      status: true,
      turnCount: true,
      durationMs: true,
      xpAwarded: true,
      tutorName: true,
      createdAt: true,
      endedAt: true,
      lastTurnAt: true,
    },
  });
}

export async function getSpeakingSession(
  userId: string,
  sessionId: string,
): Promise<TutorSessionRow | null> {
  return getDb().tutorSession.findFirst({
    where: { id: sessionId, userId, deletedAt: null },
    select: {
      id: true,
      scenarioId: true,
      language: true,
      locale: true,
      level: true,
      status: true,
      turnCount: true,
      durationMs: true,
      xpAwarded: true,
      tutorName: true,
      createdAt: true,
      endedAt: true,
      lastTurnAt: true,
      summary: true,
    },
  });
}

export async function getSessionSummary(
  userId: string,
  sessionId: string,
): Promise<SpeakingSummary | null> {
  const row = await getDb().tutorSession.findFirst({
    where: { id: sessionId, userId, deletedAt: null },
    select: { summary: true },
  });
  return parseSummary(row?.summary);
}

export async function listSessionMessages(
  sessionId: string,
  limit = 100,
): Promise<SpeakingMessageDto[]> {
  const rows = await getDb().tutorMessage.findMany({
    where: { sessionId, status: { not: "failed" } },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: {
      id: true,
      role: true,
      text: true,
      translation: true,
      reading: true,
      coach: true,
      status: true,
      audioMs: true,
      createdAt: true,
    },
  });
  return rows.map(toMessageDto);
}

/** The last N complete turns, used as model context. */
export async function getHistoryForModel(
  sessionId: string,
  turns = getHistoryTurns(),
): Promise<Array<{ role: "user" | "assistant"; text: string }>> {
  const rows = await getDb().tutorMessage.findMany({
    where: {
      sessionId,
      status: "complete",
      clientTurnId: { not: null },
    },
    orderBy: { createdAt: "desc" },
    // A "turn" is a learner message + its reply.
    take: Math.max(1, turns) * 2,
    select: { role: true, text: true },
  });

  return rows
    .reverse()
    .map((row) => ({
      role: row.role === "user" ? ("user" as const) : ("assistant" as const),
      text: row.text,
    }));
}

export async function findTurn(
  sessionId: string,
  clientTurnId: string,
): Promise<{ user: SpeakingMessageDto | null; reply: SpeakingMessageDto | null }> {
  const rows = await getDb().tutorMessage.findMany({
    where: {
      sessionId,
      clientTurnId: { in: [clientTurnId, `${clientTurnId}:reply`] },
    },
    select: {
      id: true,
      role: true,
      text: true,
      translation: true,
      reading: true,
      coach: true,
      status: true,
      audioMs: true,
      createdAt: true,
      clientTurnId: true,
    },
  });

  const userRow = rows.find((row) => row.clientTurnId === clientTurnId);
  const replyRow = rows.find(
    (row) => row.clientTurnId === `${clientTurnId}:reply`,
  );

  return {
    user: userRow ? toMessageDto(userRow) : null,
    reply: replyRow ? toMessageDto(replyRow) : null,
  };
}

export async function createUserMessage(input: {
  sessionId: string;
  clientTurnId: string;
  text: string;
  audioMs: number | null;
}): Promise<SpeakingMessageDto> {
  const row = await getDb().tutorMessage.create({
    data: {
      sessionId: input.sessionId,
      role: "user",
      text: input.text,
      clientTurnId: input.clientTurnId,
      audioMs: input.audioMs,
      status: "complete",
    },
    select: {
      id: true,
      role: true,
      text: true,
      translation: true,
      reading: true,
      coach: true,
      status: true,
      audioMs: true,
      createdAt: true,
    },
  });
  return toMessageDto(row);
}

/** Learner edited the transcript of an existing turn before resending it. */
export async function updateUserMessage(input: {
  sessionId: string;
  clientTurnId: string;
  text: string;
  audioMs: number | null;
}): Promise<void> {
  await getDb().tutorMessage.update({
    where: {
      sessionId_clientTurnId: {
        sessionId: input.sessionId,
        clientTurnId: input.clientTurnId,
      },
    },
    data: {
      text: input.text,
      audioMs: input.audioMs ?? undefined,
    },
  });
}

/** The AI's opening line. Stored once per session under `clientTurnId="opening"`. */
export async function createOpeningMessage(input: {
  sessionId: string;
  text: string;
  reading: string | null;
  translation: string | null;
  model: string;
  promptVersion: string;
  tokensIn: number | null;
  tokensOut: number | null;
}): Promise<SpeakingMessageDto> {
  const row = await getDb().tutorMessage.upsert({
    where: {
      sessionId_clientTurnId: {
        sessionId: input.sessionId,
        clientTurnId: "opening",
      },
    },
    update: {
      text: input.text,
      reading: input.reading,
      translation: input.translation,
    },
    create: {
      sessionId: input.sessionId,
      role: "assistant",
      text: input.text,
      reading: input.reading,
      translation: input.translation,
      clientTurnId: "opening",
      model: input.model,
      promptVersion: input.promptVersion,
      tokensIn: input.tokensIn,
      tokensOut: input.tokensOut,
      status: "complete",
    },
    select: {
      id: true,
      role: true,
      text: true,
      translation: true,
      reading: true,
      coach: true,
      status: true,
      audioMs: true,
      createdAt: true,
    },
  });
  return toMessageDto(row);
}

export async function saveAssistantReply(input: {
  sessionId: string;
  clientTurnId: string;
  text: string;
  reading: string | null;
  translation: string | null;
  coach: SpeakingCoach | null;
  model: string;
  promptVersion: string;
  tokensIn: number | null;
  tokensOut: number | null;
  latencyMs: number | null;
  status: SpeakingMessageStatus;
  ttsChars?: number | null;
}): Promise<SpeakingMessageDto> {
  const data = {
    sessionId: input.sessionId,
    role: "assistant",
    text: input.text,
    reading: input.reading,
    translation: input.translation,
    coach: input.coach ? asJson(input.coach) : undefined,
    grammarTip: input.coach?.correction?.explanation ?? undefined,
    model: input.model,
    promptVersion: input.promptVersion,
    tokensIn: input.tokensIn,
    tokensOut: input.tokensOut,
    latencyMs: input.latencyMs,
    status: input.status,
    ttsChars: input.ttsChars ?? undefined,
  };

  const row = await getDb().tutorMessage.upsert({
    where: {
      sessionId_clientTurnId: {
        sessionId: input.sessionId,
        clientTurnId: `${input.clientTurnId}:reply`,
      },
    },
    update: data,
    create: {
      ...data,
      clientTurnId: `${input.clientTurnId}:reply`,
    },
    select: {
      id: true,
      role: true,
      text: true,
      translation: true,
      reading: true,
      coach: true,
      status: true,
      audioMs: true,
      createdAt: true,
    },
  });
  return toMessageDto(row);
}

/**
 * Records one completed learner turn and adds the *active* time since the
 * previous turn. `addMs` is capped by the caller so a learner who comes back
 * after a long break does not burn the whole session budget while away.
 */
export async function touchSessionTurn(
  sessionId: string,
  addMs = 0,
): Promise<void> {
  await getDb().tutorSession.update({
    where: { id: sessionId },
    data: {
      turnCount: { increment: 1 },
      lastTurnAt: new Date(),
      durationMs: { increment: Math.max(0, Math.round(addMs)) },
    },
  });
}

export async function attachCoach(input: {
  sessionId: string;
  clientTurnId: string;
  coach: SpeakingCoach;
}): Promise<void> {
  await getDb().tutorMessage.updateMany({
    where: {
      sessionId: input.sessionId,
      clientTurnId: `${input.clientTurnId}:reply`,
    },
    data: {
      coach: asJson(input.coach),
      grammarTip: input.coach.correction?.explanation ?? null,
    },
  });
}

export async function attachReading(input: {
  sessionId: string;
  clientTurnId: string;
  reading: string | null;
  translation: string | null;
}): Promise<void> {
  if (!input.reading && !input.translation) return;
  await getDb().tutorMessage.updateMany({
    where: {
      sessionId: input.sessionId,
      clientTurnId: `${input.clientTurnId}:reply`,
    },
    data: {
      reading: input.reading ?? undefined,
      translation: input.translation ?? undefined,
    },
  });
}

export async function softDeleteSession(
  userId: string,
  sessionId: string,
): Promise<boolean> {
  const result = await getDb().tutorSession.updateMany({
    where: { id: sessionId, userId, deletedAt: null },
    data: { deletedAt: new Date(), status: "ended", endedAt: new Date() },
  });
  return result.count > 0;
}

export interface EndSessionInput {
  userId: string;
  sessionId: string;
  timezone: string;
  summary: SpeakingSummary;
}

export interface EndSessionResult {
  session: SpeakingSessionDto;
  summary: SpeakingSummary | null;
  xpAwarded: number;
  alreadyEnded: boolean;
  minutes: number;
}

/** Idempotent session end: XP is claimed once through `XpEvent`. */
export async function endSpeakingSession(
  input: EndSessionInput,
): Promise<EndSessionResult | { error: "NOT_FOUND" }> {
  const db = getDb();
  const session = await db.tutorSession.findFirst({
    where: { id: input.sessionId, userId: input.userId, deletedAt: null },
  });
  if (!session) return { error: "NOT_FOUND" };

  if (session.status === "ended") {
    const existing = parseSummary(session.summary);
    return {
      session: toSessionDto(session),
      summary: existing,
      xpAwarded: session.xpAwarded,
      alreadyEnded: true,
      minutes: Math.min(30, Math.round(session.durationMs / 60_000)),
    };
  }

  const turns = session.turnCount;
  // `durationMs` accumulates active practice time per turn (see
  // `touchSessionTurn`). Wall-clock time since creation would count hours of
  // idling as study minutes and inflate DailyActivity.
  const durationMs = Math.max(0, session.durationMs);
  // A session that was opened and abandoned must not record study minutes.
  const minutes =
    turns > 0
      ? Math.min(30, Math.max(1, Math.round(durationMs / 60_000)))
      : 0;
  const xpAmount = Math.min(30, turns * 2) + (turns >= 5 ? 20 : 0);

  const result = await db.$transaction(async (tx) => {
    // No turns means nothing was practised: close the session without rewards.
    const xp =
      turns > 0
        ? await awardXp(tx, {
            userId: input.userId,
            amount: xpAmount,
            sourceType: "speaking",
            sourceId: session.id,
            idempotencyKey: `speaking:${session.id}`,
            timezone: input.timezone,
          })
        : { awarded: 0 };

    if (turns > 0) {
      await touchStreak(tx, input.userId, input.timezone);
    }

    if (turns > 0 && minutes > 0) {
      const todayKey = dateKeyInTimezone(new Date(), input.timezone);
      const activityDate = new Date(`${todayKey}T00:00:00.000Z`);

      await tx.dailyActivity.upsert({
        where: {
          userId_date: { userId: input.userId, date: activityDate },
        },
        update: {
          minutes: { increment: minutes },
          xp: { increment: xp.awarded },
        },
        create: {
          userId: input.userId,
          date: activityDate,
          minutes,
          xp: xp.awarded,
        },
      });

      // Language tables have a foreign key to `Language`; skip unknown codes.
      const languageExists = await tx.language.findUnique({
        where: { code: session.language },
        select: { code: true },
      });
      if (languageExists) {
        await tx.languageDailyActivity.upsert({
          where: {
            userId_languageCode_date: {
              userId: input.userId,
              languageCode: session.language,
              date: activityDate,
            },
          },
          update: {
            minutes: { increment: minutes },
            xp: { increment: xp.awarded },
          },
          create: {
            userId: input.userId,
            languageCode: session.language,
            date: activityDate,
            minutes,
            xp: xp.awarded,
          },
        });
        await tx.userLanguageStats.upsert({
          where: {
            userId_languageCode: {
              userId: input.userId,
              languageCode: session.language,
            },
          },
          update: {
            minutesTotal: { increment: minutes },
            lastActivityAt: new Date(),
          },
          create: {
            userId: input.userId,
            languageCode: session.language,
            minutesTotal: minutes,
            lastActivityAt: new Date(),
          },
        });
      }
    }

    const updated = await tx.tutorSession.update({
      where: { id: session.id },
      data: {
        status: "ended",
        endedAt: new Date(),
        durationMs,
        summary: asJson(input.summary),
        xpAwarded: xp.awarded,
      },
      select: {
        id: true,
        scenarioId: true,
        language: true,
        locale: true,
        level: true,
        status: true,
        turnCount: true,
        durationMs: true,
        xpAwarded: true,
        tutorName: true,
        createdAt: true,
        endedAt: true,
        lastTurnAt: true,
      },
    });

    return { updated, awarded: xp.awarded };
  });

  return {
    session: toSessionDto(result.updated),
    summary: input.summary,
    xpAwarded: result.awarded,
    alreadyEnded: false,
    minutes,
  };
}

export async function listRecentSessions(
  userId: string,
  limit = 5,
): Promise<SpeakingSessionDto[]> {
  const rows = await getDb().tutorSession.findMany({
    where: { userId, deletedAt: null },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      scenarioId: true,
      language: true,
      locale: true,
      level: true,
      status: true,
      turnCount: true,
      durationMs: true,
      xpAwarded: true,
      tutorName: true,
      createdAt: true,
      endedAt: true,
      lastTurnAt: true,
    },
  });
  return rows.map(toSessionDto);
}

/** Learner turns in a session, used for the XP formula and the summary. */
export async function countLearnerTurns(sessionId: string): Promise<number> {
  return getDb().tutorMessage.count({
    where: { sessionId, role: "user", status: "complete" },
  });
}

/** Assistant text for the summary prompt, oldest first. */
export async function getTranscriptForSummary(
  sessionId: string,
): Promise<Array<{ role: "user" | "assistant"; text: string }>> {
  const rows = await getDb().tutorMessage.findMany({
    where: { sessionId, status: "complete" },
    orderBy: { createdAt: "asc" },
    take: 200,
    select: { role: true, text: true },
  });
  return rows.map((row) => ({
    role: row.role === "user" ? ("user" as const) : ("assistant" as const),
    text: row.text,
  }));
}

export async function addTtsChars(
  sessionId: string,
  clientTurnId: string,
  chars: number,
): Promise<void> {
  if (chars <= 0) return;
  await getDb().tutorMessage.updateMany({
    where: { sessionId, clientTurnId: `${clientTurnId}:reply` },
    data: { ttsChars: { increment: chars } },
  });
}
