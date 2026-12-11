import { authError, authOk } from "@/lib/api/auth-response";
import { getSessionContext } from "@/lib/auth/session";
import { completeJson, isDeepSeekConfigured } from "@/lib/ai/deepseek";
import {
  buildSummaryMessages,
  summarySchema,
  toCoachWords,
  toSummary,
} from "@/lib/speaking/prompt";
import {
  endSpeakingSession,
  getSpeakingSession,
  getTranscriptForSummary,
  listSessionMessages,
  toSessionDto,
} from "@/lib/speaking/repository";
import type { SpeakingSummary, SpeakingWord } from "@/lib/speaking/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface FallbackCopy {
  headline: (turns: number, minutes: number) => string;
  strengths: [string, string];
  priorities: [string, string];
}

const FALLBACK_COPY: Record<string, FallbackCopy> = {
  en: {
    headline: (turns, minutes) => `${turns} turns · ${minutes} min of speaking`,
    strengths: ["You kept the conversation going", "You practised a real situation"],
    priorities: ["Try one longer sentence next time", "Reuse the new words in your next session"],
  },
  id: {
    headline: (turns, minutes) => `${turns} turn · ${minutes} menit berbicara`,
    strengths: ["Kamu menjaga percakapan tetap berjalan", "Kamu berlatih situasi nyata"],
    priorities: ["Coba satu kalimat lebih panjang", "Pakai kosakata baru di sesi berikutnya"],
  },
  ja: {
    headline: (turns, minutes) => `${turns}ターン · ${minutes}分のスピーキング`,
    strengths: ["会話を続けられました", "実際の場面を練習しました"],
    priorities: ["次はもう少し長い文を試しましょう", "新しい単語を次のセッションで使いましょう"],
  },
};

function fallbackSummary(input: {
  turns: number;
  minutes: number;
  locale: string;
  level: string;
  words: SpeakingWord[];
}): SpeakingSummary {
  const copy = FALLBACK_COPY[input.locale] ?? FALLBACK_COPY.en;
  return {
    headline: copy.headline(input.turns, input.minutes),
    strengths: [copy.strengths[0], copy.strengths[1]],
    priorities: [copy.priorities[0], copy.priorities[1]],
    newWords: input.words.slice(0, 5),
    nextScenario: "free",
    estimatedLevel: input.level,
    // Marks the card as deterministic so the UI never claims the model wrote it.
    fallback: true,
  };
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const context = await getSessionContext();
  if (!context) {
    return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  }

  const { sessionId } = await params;
  const session = await getSpeakingSession(context.user.id, sessionId);
  if (!session) {
    return authError("Sesi tidak ditemukan.", 404, "SESSION_NOT_FOUND");
  }

  // A session with no learner turn earns nothing; close it silently.
  if (session.turnCount === 0) {
    const result = await endSpeakingSession({
      userId: context.user.id,
      sessionId,
      timezone: context.user.timezone || "Asia/Jakarta",
      summary: fallbackSummary({
        turns: 0,
        minutes: 0,
        locale: session.locale,
        level: session.level ?? "A1",
        words: [],
      }),
    });
    if ("error" in result) {
      return authError("Sesi tidak ditemukan.", 404, "SESSION_NOT_FOUND");
    }
    return authOk({
      session: result.session,
      summary: result.summary,
      xp: 0,
      minutes: 0,
      alreadyEnded: result.alreadyEnded,
      noTurns: true,
    });
  }

  const messages = await listSessionMessages(sessionId, 200);
  const collectedWords: SpeakingWord[] = [];
  for (const message of messages) {
    if (message.role !== "assistant" || !message.coach) continue;
    for (const word of message.coach.newWords) {
      if (!collectedWords.some((item) => item.term === word.term)) {
        collectedWords.push(word);
      }
    }
  }

  // Active practice time, not wall clock since creation (see repository).
  const estimatedMinutes = Math.min(
    30,
    Math.max(1, Math.round(session.durationMs / 60_000)),
  );

  let summary: SpeakingSummary | null = null;

  if (isDeepSeekConfigured()) {
    try {
      const transcript = await getTranscriptForSummary(sessionId);
      const completion = await completeJson({
        messages: buildSummaryMessages({
          context: {
            language: session.language,
            level: session.level,
            locale: session.locale,
            scenarioId: toSessionDto(session).scenarioId,
          },
          transcript,
        }),
        userId: context.user.id,
        schema: summarySchema,
        maxTokens: 500,
      });
      summary = toSummary(completion.data);
      summary.newWords = toCoachWords(completion.data.newWords);
    } catch {
      summary = null;
    }
  }

  if (!summary) {
    summary = fallbackSummary({
      turns: session.turnCount,
      minutes: estimatedMinutes,
      locale: session.locale,
      level: session.level ?? "A1",
      words: collectedWords,
    });
  }

  const result = await endSpeakingSession({
    userId: context.user.id,
    sessionId,
    timezone: context.user.timezone || "Asia/Jakarta",
    summary,
  });

  if ("error" in result) {
    return authError("Sesi tidak ditemukan.", 404, "SESSION_NOT_FOUND");
  }

  return authOk({
    session: result.session,
    summary: result.summary,
    xp: result.xpAwarded,
    minutes: result.minutes,
    alreadyEnded: result.alreadyEnded,
    noTurns: false,
  });
}
