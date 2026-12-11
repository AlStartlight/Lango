import { authError, authOk } from "@/lib/api/auth-response";
import { getSessionContext } from "@/lib/auth/session";
import { getSpeakingLimits } from "@/lib/speaking/config";
import { getSpeakingUsage } from "@/lib/speaking/quota";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Rolling-24h quota view. The hub renders "24 jam terakhir", not "hari ini". */
export async function GET() {
  const context = await getSessionContext();
  if (!context) {
    return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  }

  const usage = await getSpeakingUsage(context.user.id);
  return authOk({ usage, limits: getSpeakingLimits() });
}
