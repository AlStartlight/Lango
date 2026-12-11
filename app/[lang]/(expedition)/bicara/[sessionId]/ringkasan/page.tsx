import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Clock, Sparkles, Trophy } from "lucide-react";
import { getSessionContext } from "@/lib/auth/session";
import {
  getSessionSummary,
  getSpeakingSession,
  toSessionDto,
} from "@/lib/speaking/repository";
import { getSpeakingScenario } from "@/lib/speaking/scenarios";
import { speakingCopy } from "@/components/speaking/speaking-copy";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
};

function normalizeLocale(value: string): "en" | "id" | "ja" {
  if (value === "id") return "id";
  if (value === "ja" || value === "jp") return "ja";
  return "en";
}

export default async function SpeakingSummaryPage({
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
  const summary = await getSessionSummary(context.user.id, sessionId);
  const copy = speakingCopy(normalizeLocale(session.locale));
  const minutes = Math.min(30, Math.round(session.durationMs / 60_000));
  const scenarioTitle =
    copy.scenario[session.scenarioId]?.title ??
    getSpeakingScenario(session.scenarioId, session.language).title;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-5 sm:px-6 lg:py-8">
      <header className="rounded-3xl bg-exp-primary-container p-5 text-exp-on-primary-container sm:p-6">
        <p className="text-[10px] font-extrabold uppercase tracking-wide text-exp-on-primary-container/70">
          {scenarioTitle} · {session.language}
        </p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {copy.summary.title}
        </h1>
        <p className="mt-1 text-sm font-semibold text-exp-on-primary-container/85">
          {summary?.headline ?? `${session.turnCount} ${copy.summary.turns}`}
        </p>
      </header>

      <section className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-3 text-center">
          <Clock className="mx-auto h-4 w-4 text-exp-primary" aria-hidden="true" />
          <p className="mt-1 text-lg font-extrabold text-exp-on-surface">
            {session.turnCount}
          </p>
          <p className="text-[10px] font-bold uppercase tracking-wide text-exp-outline">
            {copy.summary.turns}
          </p>
        </div>
        <div className="rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-3 text-center">
          <Sparkles className="mx-auto h-4 w-4 text-exp-primary" aria-hidden="true" />
          <p className="mt-1 text-lg font-extrabold text-exp-on-surface">
            {minutes}
          </p>
          <p className="text-[10px] font-bold uppercase tracking-wide text-exp-outline">
            {copy.summary.minutes}
          </p>
        </div>
        <div className="rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-3 text-center">
          <Trophy className="mx-auto h-4 w-4 text-exp-primary" aria-hidden="true" />
          <p className="mt-1 text-lg font-extrabold text-exp-on-surface">
            +{session.status === "ended" ? session.xpAwarded : 0}
          </p>
          <p className="text-[10px] font-bold uppercase tracking-wide text-exp-outline">
            {copy.summary.xp}
          </p>
        </div>
      </section>

      {session.turnCount === 0 ? (
        <p className="rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-4 text-sm font-semibold text-exp-on-surface-variant">
          {copy.summary.noTurns}
        </p>
      ) : null}

      {summary ? (
        <>
          <section className="rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-4">
            <h2 className="text-sm font-extrabold text-exp-on-surface">
              {copy.summary.strengths}
            </h2>
            <ul className="mt-2 list-disc pl-5 text-sm font-semibold text-exp-on-surface-variant">
              {summary.strengths.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-4">
            <h2 className="text-sm font-extrabold text-exp-on-surface">
              {copy.summary.priorities}
            </h2>
            <ul className="mt-2 list-disc pl-5 text-sm font-semibold text-exp-on-surface-variant">
              {summary.priorities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          {summary.newWords.length > 0 ? (
            <section className="rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-4">
              <h2 className="text-sm font-extrabold text-exp-on-surface">
                {copy.summary.newWords}
              </h2>
              <ul className="mt-2 flex flex-col gap-1.5">
                {summary.newWords.map((word) => (
                  <li key={word.term} className="text-sm font-semibold">
                    <span className="font-extrabold">{word.term}</span>
                    {word.reading ? (
                      <span className="text-exp-on-surface-variant"> · {word.reading}</span>
                    ) : null}
                    <span className="text-exp-on-surface-variant"> — {word.meaning}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {summary.fallback ? (
            <p className="text-[11px] font-semibold text-exp-outline">
              {copy.summary.fallback}
            </p>
          ) : null}
        </>
      ) : null}

      <p className="text-[11px] font-semibold leading-5 text-exp-on-surface-variant">
        {copy.honesty}
      </p>

      <Link
        href={`/${lang}/bicara`}
        className="inline-flex w-fit items-center gap-2 rounded-xl bg-exp-primary px-4 py-2.5 text-sm font-extrabold text-exp-on-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {copy.summary.back}
      </Link>
    </div>
  );
}
