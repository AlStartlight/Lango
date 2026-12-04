import { z } from "zod";
import { authError, authOk } from "@/lib/api/auth-response";
import { getSessionContext } from "@/lib/auth/session";
import { submitJejakDeduction } from "@/lib/jejak/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  caseId: z.string().min(3).max(200),
  optionId: z.string().min(1).max(80),
  evidenceIds: z.array(z.string().min(1).max(200)).max(10),
  timeline: z.array(z.string().min(1).max(200)).max(10),
  /** Bahasa umpan balik/penjelasan; mengikuti bahasa tampilan halaman. */
  explanationLocale: z.enum(["id", "en", "ja"]).optional(),
});

export async function POST(request: Request) {
  const context = await getSessionContext();
  if (!context) return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return authError("Deduksi tidak valid.", 400, "INVALID_DEDUCTION");
  }
  const result = await submitJejakDeduction({
    userId: context.user.id,
    timezone: context.user.timezone,
    explanationLocale:
      parsed.data.explanationLocale ?? context.user.explanationLocale,
    ...parsed.data,
  });
  if ("error" in result) {
    if (result.error === "LOCKED") {
      return authError("Selesaikan semua Adegan sebelum menyimpulkan.", 409, "CASE_LOCKED");
    }
    if (result.error === "ALREADY_COMPLETED") {
      return authError("Berkas ini sudah selesai.", 409, "CASE_COMPLETED");
    }
    return authError("Berkas tidak ditemukan.", 404, "CASE_NOT_FOUND");
  }
  return authOk(result);
}
