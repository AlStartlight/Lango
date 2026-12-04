import { z } from "zod";
import { authError, authOk } from "@/lib/api/auth-response";
import { getSessionContext } from "@/lib/auth/session";
import { claimJejakQuest } from "@/lib/jejak/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  key: z.enum(["scene", "correct", "review"]),
});

export async function POST(request: Request) {
  const context = await getSessionContext();
  if (!context) return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return authError("Jejak Harian tidak valid.", 400, "INVALID_QUEST");
  }
  const result = await claimJejakQuest({
    userId: context.user.id,
    timezone: context.user.timezone,
    key: parsed.data.key,
  });
  if (!result) return authError("Jejak Harian tidak ditemukan.", 404, "QUEST_NOT_FOUND");
  return authOk(result);
}
