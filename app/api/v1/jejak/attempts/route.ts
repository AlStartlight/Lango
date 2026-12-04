import { z } from "zod";
import { authError, authOk } from "@/lib/api/auth-response";
import { getSessionContext } from "@/lib/auth/session";
import { saveJejakAttempt } from "@/lib/jejak/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  caseId: z.string().min(3).max(200),
  sceneId: z.string().min(3).max(200),
  exerciseId: z.string().min(3).max(200),
  clientAttemptId: z.string().min(8).max(80),
  answer: z.object({
    choiceId: z.string().max(80).optional(),
    order: z.array(z.string().max(80)).max(20).optional(),
  }),
  timeSpentMs: z.number().int().min(0).max(30 * 60 * 1000).optional(),
  /** Bahasa umpan balik/penjelasan; mengikuti bahasa tampilan halaman. */
  explanationLocale: z.enum(["id", "en", "ja"]).optional(),
});

export async function POST(request: Request) {
  const context = await getSessionContext();
  if (!context) return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return authError("Jawaban tidak valid.", 400, "INVALID_REQUEST");
  }
  const result = await saveJejakAttempt({
    userId: context.user.id,
    timezone: context.user.timezone,
    explanationLocale:
      parsed.data.explanationLocale ?? context.user.explanationLocale,
    ...parsed.data,
  });
  if ("error" in result) {
    if (result.error === "LOCKED") {
      return authError("Adegan ini masih terkunci.", 409, "SCENE_LOCKED");
    }
    return authError("Latihan tidak ditemukan.", 404, "EXERCISE_NOT_FOUND");
  }
  return authOk(result);
}
