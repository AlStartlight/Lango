import { z } from "zod";
import { authError, authOk, firstZodMessage } from "@/lib/api/auth-response";
import { getSessionContext } from "@/lib/auth/session";
import { completeText, isDeepSeekConfigured } from "@/lib/ai/deepseek";
import { isBudgetTripped } from "@/lib/speaking/budget";
import { getSpeakingLimits, isSpeakingEnabled } from "@/lib/speaking/config";
import {
  buildOpeningMessages,
  PROMPT_VERSION,
  sanitizeReply,
} from "@/lib/speaking/prompt";
import { checkSessionQuota } from "@/lib/speaking/quota";
import {
  createOpeningMessage,
  createSpeakingSession,
  listRecentSessions,
  toSessionDto,
} from "@/lib/speaking/repository";
import { isSpeakingScenarioId } from "@/lib/speaking/scenarios";
import { LANGUAGE_CODES, UI_LOCALE_SET } from "@/lib/i18n/locales";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const bodySchema = z.object({
  scenarioId: z.string().trim().min(2).max(40),
  language: z.enum(LANGUAGE_CODES),
  locale: z.string().optional(),
});

function resolveLocale(requested: string | undefined, fallback: string): string {
  if (requested && UI_LOCALE_SET.has(requested)) return requested;
  return UI_LOCALE_SET.has(fallback) ? fallback : "en";
}

export async function GET() {
  const context = await getSessionContext();
  if (!context) {
    return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  }

  const sessions = await listRecentSessions(context.user.id, 5);
  return authOk({ sessions });
}

export async function POST(request: Request) {
  const context = await getSessionContext();
  if (!context) {
    return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  }

  if (!isSpeakingEnabled()) {
    return authError(
      "Ruang Bicara sedang istirahat.",
      403,
      "SPEAKING_DISABLED",
    );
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

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return authError(firstZodMessage(parsed.error), 400, "INVALID_INPUT");
  }

  // Modes are per language: a Japanese konbini must not be playable in Arabic.
  if (!isSpeakingScenarioId(parsed.data.scenarioId, parsed.data.language)) {
    return authError(
      "Mode percakapan ini tidak tersedia untuk bahasa tersebut.",
      400,
      "INVALID_INPUT",
    );
  }

  const quota = await checkSessionQuota(context.user.id);
  if (!quota.allowed) {
    return authError(
      quota.scope === "session"
        ? "Kuota sesi 24 jam sudah habis."
        : "Kuota latihan 24 jam sudah habis.",
      429,
      "QUOTA_EXCEEDED",
    );
  }

  const locale = resolveLocale(
    parsed.data.locale,
    context.user.explanationLocale,
  );
  const level = context.user.curriculumLevel ?? context.user.cefrLevel ?? null;

  const sessionRow = await createSpeakingSession({
    userId: context.user.id,
    scenarioId: parsed.data.scenarioId,
    language: parsed.data.language,
    locale,
    level,
  });

  const session = toSessionDto(sessionRow);
  const promptContext = {
    language: session.language,
    level: session.level,
    locale: session.locale,
    scenarioId: session.scenarioId,
  };

  // The opening line is a cheap non-streaming call. If it fails, the session
  // still exists and the learner can speak or type first.
  let opening = null as ReturnType<typeof toOpening> | null;
  try {
    const completion = await completeText({
      messages: buildOpeningMessages({ context: promptContext }),
      userId: context.user.id,
      maxTokens: 120,
      temperature: 0.8,
    });
    const text = sanitizeReply(completion.text);
    if (text) {
      const saved = await createOpeningMessage({
        sessionId: session.id,
        text,
        reading: null,
        translation: null,
        model: process.env.DEEPSEEK_CHAT_MODEL?.trim() || "deepseek-flash",
        promptVersion: PROMPT_VERSION,
        tokensIn: completion.usage?.promptTokens ?? null,
        tokensOut: completion.usage?.completionTokens ?? null,
      });
      opening = toOpening(saved);
    }
  } catch {
    // Degrade gracefully: the room opens with a "your turn" prompt instead.
    opening = null;
  }

  return authOk(
    {
      session,
      opening,
      limits: getSpeakingLimits(),
      usage: quota.usage,
    },
    201,
  );
}

function toOpening(message: {
  id: string;
  text: string;
  translation: string | null;
  reading: string | null;
  createdAt: string;
}) {
  return {
    id: message.id,
    text: message.text,
    translation: message.translation,
    reading: message.reading,
    createdAt: message.createdAt,
  };
}
