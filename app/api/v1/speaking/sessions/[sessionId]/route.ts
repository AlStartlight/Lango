import { authError, authOk } from "@/lib/api/auth-response";
import { getSessionContext } from "@/lib/auth/session";
import {
  getSessionSummary,
  getSpeakingSession,
  listSessionMessages,
  softDeleteSession,
  toSessionDto,
} from "@/lib/speaking/repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const context = await getSessionContext();
  if (!context) {
    return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  }

  const { sessionId } = await params;
  const row = await getSpeakingSession(context.user.id, sessionId);
  if (!row) {
    return authError("Sesi tidak ditemukan.", 404, "SESSION_NOT_FOUND");
  }

  const [messages, summary] = await Promise.all([
    listSessionMessages(sessionId),
    getSessionSummary(context.user.id, sessionId),
  ]);

  return authOk({
    session: toSessionDto(row),
    messages,
    summary,
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const context = await getSessionContext();
  if (!context) {
    return authError("Sesi tidak ditemukan.", 401, "UNAUTHORIZED");
  }

  const { sessionId } = await params;
  const deleted = await softDeleteSession(context.user.id, sessionId);
  if (!deleted) {
    return authError("Sesi tidak ditemukan.", 404, "SESSION_NOT_FOUND");
  }

  return authOk({ deleted: true });
}
