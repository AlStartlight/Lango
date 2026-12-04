import { z } from "zod";
import { authError, authOk } from "@/lib/api/auth-response";
import { getSessionContext } from "@/lib/auth/session";
import { saveJejakSceneProgress } from "@/lib/jejak/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  caseId: z.string().min(3).max(200),
  sceneId: z.string().min(3).max(200),
  clientEventId: z.string().min(8).max(120),
  status: z.enum(["in_progress", "completed"]),
  minutes: z.number().int().min(0).max(30).optional(),
});

export async function POST(request: Request) {
  const context = await getSessionContext();
  if (!context) return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return authError("Progres tidak valid.", 400, "INVALID_PROGRESS");
  }
  const result = await saveJejakSceneProgress({
    userId: context.user.id,
    timezone: context.user.timezone,
    ...parsed.data,
  });
  if ("error" in result) {
    if (result.error === "LOCKED") {
      return authError("Adegan ini masih terkunci.", 409, "SCENE_LOCKED");
    }
    return authError("Adegan tidak ditemukan.", 404, "SCENE_NOT_FOUND");
  }
  return authOk(result);
}
