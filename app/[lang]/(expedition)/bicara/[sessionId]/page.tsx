import { notFound, redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getSpeakingLimits, getTtsMode } from "@/lib/speaking/config";
import {
  getSpeakingSession,
  listSessionMessages,
  toSessionDto,
} from "@/lib/speaking/repository";
import { getSpeakingScenario } from "@/lib/speaking/scenarios";
import { SpeakingRoom } from "@/components/speaking/speaking-room";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
};

function normalizeLocale(value: string): "en" | "id" | "ja" {
  if (value === "id") return "id";
  if (value === "ja" || value === "jp") return "ja";
  return "en";
}

export default async function SpeakingRoomPage({
  params,
}: {
  params: Promise<{ lang: string; sessionId: string }>;
}) {
  const { lang, sessionId } = await params;
  const context = await getSessionContext();
  if (!context) redirect(`/${lang}/sign-in`);

  const row = await getSpeakingSession(context.user.id, sessionId);
  if (!row) notFound();

  const session = toSessionDto(row);

  if (session.status === "ended") {
    redirect(`/${lang}/bicara/${sessionId}/ringkasan`);
  }

  const messages = await listSessionMessages(sessionId);
  const limits = getSpeakingLimits();
  // Local modes keep their native name (コンビニ, Warung); shared modes are
  // localised by the client through `speaking-copy`.
  const scenarioTitle = getSpeakingScenario(
    session.scenarioId,
    session.language,
  ).title;

  return (
    <SpeakingRoom
      lang={lang}
      locale={normalizeLocale(session.locale)}
      session={session}
      scenarioTitle={scenarioTitle}
      initialMessages={messages}
      remainingTurns={Math.max(0, limits.turnsPerSession - session.turnCount)}
      ttsMode={getTtsMode()}
    />
  );
}
