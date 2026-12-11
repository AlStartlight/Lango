import { z } from "zod";
import { authError } from "@/lib/api/auth-response";
import { getSessionContext } from "@/lib/auth/session";
import {
  completeJson,
  DeepSeekError,
  isDeepSeekConfigured,
  streamChat,
  transcribe,
} from "@/lib/ai/deepseek";
import { MAX_AUDIO_BYTES, validateWav } from "@/lib/speaking/audio";
import {
  estimateAsrUsd,
  estimateChatUsd,
  isBudgetTripped,
  recordSpend,
} from "@/lib/speaking/budget";
import {
  getAsrMode,
  getCoachMode,
  getSpeakingLimits,
  isSpeakingEnabled,
} from "@/lib/speaking/config";
import {
  buildCoachMessages,
  buildConversationMessages,
  coachSchema,
  PROMPT_VERSION,
  sanitizeReply,
  toCoach,
  toReplyMeta,
} from "@/lib/speaking/prompt";
import { checkTurnQuota, getSpeakingUsage } from "@/lib/speaking/quota";
import {
  createUserMessage,
  findTurn,
  getHistoryForModel,
  getSpeakingSession,
  saveAssistantReply,
  toSessionDto,
  touchSessionTurn,
  updateUserMessage,
  attachCoach,
  attachReading,
} from "@/lib/speaking/repository";
import { createSseResponse } from "@/lib/speaking/sse";
import type { SpeakingErrorCode } from "@/lib/speaking/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 90;

const CLIENT_TURN_ID = /^[A-Za-z0-9_-]{8,80}$/;

const MAX_TRANSCRIPT_CHARS = 500;

/**
 * Idle time still counts as practice up to this cap. Without it, a learner who
 * pauses for a coffee would burn the 10-minute session budget while away; with
 * no cap at all, wall-clock time would make a session useless after 10 minutes.
 */
const SESSION_GAP_CAP_MS = 2 * 60_000;

interface ParsedTurn {
  clientTurnId: string;
  transcript: string | null;
  audio: File | null;
  audioMs: number | null;
}

function parseJsonBody(raw: unknown): ParsedTurn | null {
  const schema = z.object({
    clientTurnId: z.string(),
    transcript: z.string().optional(),
    audioMs: z.number().int().min(0).max(120_000).optional(),
  });
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    clientTurnId: parsed.data.clientTurnId,
    transcript: parsed.data.transcript ?? null,
    audio: null,
    audioMs: parsed.data.audioMs ?? null,
  };
}

async function parseTurnRequest(request: Request): Promise<ParsedTurn | null> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    if (!form) return null;

    const clientTurnId = form.get("clientTurnId");
    if (typeof clientTurnId !== "string") return null;

    const transcriptValue = form.get("transcript");
    const audioValue = form.get("audio");
    const audioMsValue = form.get("audioMs");

    return {
      clientTurnId,
      transcript: typeof transcriptValue === "string" ? transcriptValue : null,
      audio:
        audioValue instanceof File && audioValue.size > 0 ? audioValue : null,
      audioMs:
        typeof audioMsValue === "string" && Number.isFinite(Number(audioMsValue))
          ? Number(audioMsValue)
          : null,
    };
  }

  return parseJsonBody(await request.json().catch(() => null));
}

function sseError(
  code: SpeakingErrorCode,
  message: string,
  retryable: boolean,
) {
  return { code, message, retryable };
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const context = await getSessionContext();
  if (!context) {
    return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  }

  if (!isSpeakingEnabled()) {
    return authError("Ruang Bicara sedang istirahat.", 403, "SPEAKING_DISABLED");
  }
  if (!isDeepSeekConfigured()) {
    return authError(
      "Layanan AI belum dikonfigurasi.",
      503,
      "AI_NOT_CONFIGURED",
    );
  }
  if (isBudgetTripped()) {
    return authError(
      "Batas biaya harian tercapai. Coba lagi besok.",
      503,
      "BUDGET_EXCEEDED",
    );
  }

  const { sessionId } = await params;

  const turn = await parseTurnRequest(request);
  if (!turn) {
    return authError("Permintaan tidak valid.", 400, "INVALID_INPUT");
  }
  if (!CLIENT_TURN_ID.test(turn.clientTurnId)) {
    return authError("ID turn tidak valid.", 400, "INVALID_INPUT");
  }
  // Audio XOR transcript: never trust two sources for one utterance.
  if (turn.audio && turn.transcript) {
    return authError(
      "Kirim audio atau teks, bukan keduanya.",
      400,
      "INVALID_INPUT",
    );
  }
  if (!turn.audio && !turn.transcript?.trim()) {
    return authError("Tidak ada ucapan untuk diproses.", 400, "INVALID_INPUT");
  }
  if (turn.audio && turn.audio.size > MAX_AUDIO_BYTES) {
    return authError("Audio terlalu besar.", 413, "AUDIO_TOO_LARGE");
  }
  if (turn.audio && getAsrMode() === "client") {
    return authError(
      "Transkripsi audio dinonaktifkan. Pakai input teks.",
      415,
      "ASR_DISABLED",
    );
  }

  const session = await getSpeakingSession(context.user.id, sessionId);
  if (!session) {
    return authError("Sesi tidak ditemukan.", 404, "SESSION_NOT_FOUND");
  }
  if (session.status !== "active") {
    return authError("Sesi ini sudah selesai.", 409, "SESSION_ENDED");
  }

  const limits = getSpeakingLimits();
  if (session.turnCount >= limits.turnsPerSession) {
    return authError(
      "Batas turn sesi ini tercapai.",
      409,
      "SESSION_TURN_LIMIT",
    );
  }

  // The session clock measures *active* practice time (accumulated in
  // `TutorSession.durationMs`), never wall-clock time since creation. The first
  // turn starts the clock, so a session opened hours ago but never used still
  // works instead of failing with a misleading 409.
  if (
    session.turnCount > 0 &&
    session.durationMs >= limits.maxSessionMinutes * 60_000
  ) {
    return authError("Batas waktu sesi tercapai.", 409, "SESSION_TIME_LIMIT");
  }

  const quota = await checkTurnQuota(context.user.id);
  if (!quota.allowed) {
    return authError(
      "Kuota latihan 24 jam sudah habis.",
      429,
      "QUOTA_EXCEEDED",
    );
  }

  // Idempotent replay: a network retry must not bill a second LLM turn.
  const existing = await findTurn(sessionId, turn.clientTurnId);
  if (
    existing.user &&
    existing.reply &&
    existing.reply.status === "complete"
  ) {
    return createSseResponse(async (sink) => {
      sink.send("meta", {
        sessionId,
        clientTurnId: turn.clientTurnId,
        messageId: existing.reply!.id,
        replayed: true,
      });
      sink.send("transcript", {
        text: existing.user!.text,
        audioMs: existing.user!.audioMs,
        source: "replay",
      });
      sink.send("delta", { text: existing.reply!.text });
      if (existing.reply!.coach) {
        sink.send("coach", {
          ...existing.reply!.coach,
          reading: existing.reply!.reading,
          translation: existing.reply!.translation,
        });
      }
      sink.send("done", {
        messageId: existing.reply!.id,
        text: existing.reply!.text,
        usage: {},
        remaining: {
          turns: limits.turnsPerSession - session.turnCount,
          turns24h: Math.max(0, limits.turnsPer24h - quota.usage.turns),
        },
      });
    }, request.signal);
  }

  const promptContext = {
    language: session.language,
    level: session.level,
    locale: session.locale,
    scenarioId: toSessionDto(session).scenarioId,
  };

  return createSseResponse(async (sink, signal) => {
    sink.send("meta", {
      sessionId,
      clientTurnId: turn.clientTurnId,
      turn: session.turnCount + 1,
    });

    // 1. Resolve the learner's words. A client transcript costs nothing; ASR is
    //    the only paid STT path and runs only when audio actually arrives.
    let transcriptText = turn.transcript?.trim() ?? "";
    let source: "client" | "deepseek-asr" = "client";
    let audioMs = turn.audioMs;

    if (turn.audio) {
      const bytes = await turn.audio.arrayBuffer();
      const wav = validateWav(bytes, { maxSeconds: limits.maxAudioSeconds });
      if (!wav.ok) {
        sink.send(
          "error",
          sseError(wav.code, wav.message, false),
        );
        return;
      }
      audioMs = wav.durationMs;

      const asr = await transcribe({
        audio: bytes,
        mimeType: turn.audio.type || "audio/wav",
        signal,
      });
      transcriptText = asr.text.trim();
      source = "deepseek-asr";
      if (asr.durationMs > 0) audioMs = asr.durationMs;
      recordSpend(estimateAsrUsd(audioMs ?? 0));
    }

    if (!transcriptText) {
      sink.send(
        "error",
        sseError(
          "TRANSCRIPT_EMPTY",
          "Tidak ada suara yang terdengar. Coba lagi.",
          true,
        ),
      );
      return;
    }
    transcriptText = transcriptText.slice(0, MAX_TRANSCRIPT_CHARS);

    sink.send("transcript", {
      text: transcriptText,
      audioMs: audioMs ?? 0,
      source,
    });

    // 2. Read history *before* writing this turn, so the current utterance is
    //    not duplicated in the prompt.
    const history = await getHistoryForModel(sessionId);

    if (existing.user) {
      // The learner edited the transcript and resent the same turn id.
      await updateUserMessage({
        sessionId,
        clientTurnId: turn.clientTurnId,
        text: transcriptText,
        audioMs: audioMs ?? null,
      });
    } else {
      await createUserMessage({
        sessionId,
        clientTurnId: turn.clientTurnId,
        text: transcriptText,
        audioMs: audioMs ?? null,
      });
    }

    // 3. Stream the reply.
    const messages = buildConversationMessages({
      context: promptContext,
      history,
      learnerTurn: transcriptText,
    });

    const llmStartedAt = Date.now();
    let rawReply = "";
    let tokensIn: number | null = null;
    let tokensOut: number | null = null;

    try {
      for await (const chunk of streamChat({
        messages,
        userId: context.user.id,
        signal,
      })) {
        if (chunk.delta) {
          rawReply += chunk.delta;
          sink.send("delta", { text: chunk.delta });
        }
        if (chunk.usage) {
          tokensIn = chunk.usage.promptTokens;
          tokensOut = chunk.usage.completionTokens;
          recordSpend(estimateChatUsd(chunk.usage));
        }
      }
    } catch (error) {
      const partial = sanitizeReply(rawReply);
      if (partial) {
        await saveAssistantReply({
          sessionId,
          clientTurnId: turn.clientTurnId,
          text: partial,
          reading: null,
          translation: null,
          coach: null,
          model: process.env.DEEPSEEK_CHAT_MODEL?.trim() || "deepseek-flash",
          promptVersion: PROMPT_VERSION,
          tokensIn,
          tokensOut,
          latencyMs: Date.now() - llmStartedAt,
          status: "aborted",
        });
      }
      throw error;
    }

    const reply = sanitizeReply(rawReply);
    if (!reply) {
      sink.send(
        "error",
        sseError("AI_UNAVAILABLE", "AI tidak memberikan balasan.", true),
      );
      return;
    }

    const saved = await saveAssistantReply({
      sessionId,
      clientTurnId: turn.clientTurnId,
      text: reply,
      reading: null,
      translation: null,
      coach: null,
      model: process.env.DEEPSEEK_CHAT_MODEL?.trim() || "deepseek-flash",
      promptVersion: PROMPT_VERSION,
      tokensIn,
      tokensOut,
      latencyMs: Date.now() - llmStartedAt,
      status: "complete",
    });

    const activeGapMs =
      session.turnCount === 0
        ? 0
        : Math.min(
            Date.now() - (session.lastTurnAt ?? session.createdAt).getTime(),
            SESSION_GAP_CAP_MS,
          );
    await touchSessionTurn(sessionId, activeGapMs);

    // 4. Coach (+ romanisation + translation on the same call). A coach failure
    //    is never a turn failure: the learner already has the reply.
    if (getCoachMode() === "turn") {
      try {
        const completion = await completeJson({
          messages: buildCoachMessages({
            context: promptContext,
            learnerTranscript: transcriptText,
            assistantReply: reply,
          }),
          userId: context.user.id,
          schema: coachSchema,
          // The coach returns correction + 2 words + tip + romanisation +
          // translation in one object; 320 truncated the tail.
          maxTokens: 420,
          signal,
        });

        const coach = toCoach(completion.data);
        const meta = toReplyMeta(completion.data);
        await attachCoach({
          sessionId,
          clientTurnId: turn.clientTurnId,
          coach,
        });
        await attachReading({
          sessionId,
          clientTurnId: turn.clientTurnId,
          reading: meta.reading,
          translation: meta.translation,
        });
        recordSpend(estimateChatUsd(completion.usage));

        sink.send("coach", {
          ...coach,
          reading: meta.reading,
          translation: meta.translation,
          messageId: saved.id,
        });
      } catch (error) {
        // The reply stands on its own, but a broken coach must be observable
        // in the server log (code only — never the transcript).
        if (error instanceof DeepSeekError) {
          console.error(
            `[speaking] coach failed: ${error.code}${error.status ? ` (${error.status})` : ""}`,
          );
        }
      }
    }

    // 5. Done, with the learner's remaining budget in the same payload.
    const usage = await getSpeakingUsage(context.user.id);
    sink.send("done", {
      messageId: saved.id,
      text: reply,
      usage: {
        tokensIn,
        tokensOut,
        asrMs: source === "deepseek-asr" ? audioMs : 0,
      },
      remaining: {
        turns: Math.max(0, limits.turnsPerSession - (session.turnCount + 1)),
        turns24h: Math.max(0, limits.turnsPer24h - usage.turns),
      },
    });
  }, request.signal);
}
