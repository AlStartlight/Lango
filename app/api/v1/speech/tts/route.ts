import { z } from "zod";
import { authError, firstZodMessage } from "@/lib/api/auth-response";
import { getSessionContext } from "@/lib/auth/session";
import { isDeepSeekConfigured, synthesize } from "@/lib/ai/deepseek";
import { isBudgetTripped } from "@/lib/speaking/budget";
import { getDailyTtsChars, getTtsMode } from "@/lib/speaking/config";
import { checkTtsQuota } from "@/lib/speaking/quota";
import { addTtsChars } from "@/lib/speaking/repository";
import { DEEPSEEK_TTS_LANGUAGES } from "@/lib/speaking/types";
import { prisma as prismaClient } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const bodySchema = z.object({
  messageId: z.string().min(3).max(80),
  text: z.string().trim().min(1).max(300),
  language: z.string().min(2).max(8),
  gender: z.enum(["female", "male"]).optional(),
});

/**
 * Optional paid TTS. The default voice path is the browser's Web Speech API,
 * which costs nothing and never reaches this route.
 *
 * Guard: the requested text must be a substring of an assistant message the
 * caller owns, so this endpoint cannot be used as a free text-to-speech API.
 */
export async function POST(request: Request) {
  const context = await getSessionContext();
  if (!context) {
    return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  }

  if (getTtsMode() !== "deepseek") {
    return authError(
      "Suara DeepSeek tidak aktif. Pakai suara browser.",
      403,
      "TTS_DISABLED",
    );
  }
  if (!isDeepSeekConfigured()) {
    return authError("Layanan AI belum dikonfigurasi.", 503, "AI_NOT_CONFIGURED");
  }
  if (isBudgetTripped()) {
    return authError(
      "Batas biaya harian tercapai.",
      503,
      "BUDGET_EXCEEDED",
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return authError(firstZodMessage(parsed.error), 400, "INVALID_INPUT");
  }

  if (!DEEPSEEK_TTS_LANGUAGES.has(parsed.data.language)) {
    return authError(
      "Bahasa ini belum punya suara DeepSeek.",
      415,
      "TTS_LANGUAGE_UNSUPPORTED",
    );
  }

  if (!prismaClient) {
    return authError("Layanan AI belum dikonfigurasi.", 503, "AI_NOT_CONFIGURED");
  }

  const message = await prismaClient.tutorMessage.findFirst({
    where: {
      id: parsed.data.messageId,
      role: "assistant",
      session: { userId: context.user.id, deletedAt: null },
    },
    select: {
      id: true,
      text: true,
      sessionId: true,
      clientTurnId: true,
      createdAt: true,
    },
  });

  if (!message) {
    return authError("Pesan tidak ditemukan.", 404, "SESSION_NOT_FOUND");
  }

  // Anti-abuse: only annotate text the model already produced.
  if (!message.text.includes(parsed.data.text)) {
    return authError("Teks tidak cocok dengan pesan.", 400, "INVALID_INPUT");
  }

  const quota = await checkTtsQuota(context.user.id, parsed.data.text.length);
  if (!quota.allowed) {
    return authError(
      "Kuota suara 24 jam sudah habis. Suara browser tetap tersedia.",
      429,
      "QUOTA_EXCEEDED",
    );
  }

  try {
    const audio = await synthesize({
      text: parsed.data.text,
      voiceId: parsed.data.gender === "male" ? "tide" : "stella",
    });

    // Counted after the provider accepted the request, and only for paid audio.
    const chars = parsed.data.text.length;
    const turnId = message.clientTurnId?.replace(/:reply$/, "");
    if (turnId) {
      await addTtsChars(message.sessionId, turnId, chars);
    }

    return new Response(audio.body, {
      headers: {
        "Content-Type": audio.contentType,
        "Cache-Control": "no-store",
        "X-Tts-Chars": String(chars),
        "X-Tts-Quota-Remaining": String(
          Math.max(0, getDailyTtsChars() - quota.usage.ttsChars - chars),
        ),
      },
    });
  } catch {
    return authError(
      "Suara DeepSeek gagal. Coba suara browser.",
      503,
      "AI_UNAVAILABLE",
    );
  }
}
