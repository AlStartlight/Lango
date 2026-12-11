import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock, Globe2, Mic, Sparkles, Timer } from "lucide-react";
import { getSessionContext } from "@/lib/auth/session";
import {
  CONTENT_LANGUAGE_ENGLISH_LABELS,
  LANGUAGE_CODES,
  isLanguageCode,
  isUiLocale,
  resolveContentLanguage,
} from "@/lib/i18n/locales";
import { getSpeakingLimits, isSpeakingEnabled } from "@/lib/speaking/config";
import { getSpeakingUsage } from "@/lib/speaking/quota";
import {
  getSpeakingScenarios,
  listSpeakingScenarios,
} from "@/lib/speaking/scenarios";
import { listRecentSessions } from "@/lib/speaking/repository";
import { speakingCopy, speakingFill } from "@/components/speaking/speaking-copy";
import { StartSessionButton } from "@/components/speaking/start-session-button";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
};

function normalizeLocale(value: string): "en" | "id" | "ja" {
  if (value === "id") return "id";
  if (value === "ja" || value === "jp") return "ja";
  return "en";
}

export default async function BicaraPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ language?: string }>;
}) {
  const { lang } = await params;
  const query = await searchParams;
  const context = await getSessionContext();
  if (!context) redirect(`/${lang}/sign-in`);

  const locale = normalizeLocale(context.user.explanationLocale || lang);
  const copy = speakingCopy(locale);
  const uiLocale = isUiLocale(lang) ? lang : "en";
  const profileLanguage = resolveContentLanguage(
    context.user.targetLanguage ?? context.user.learningLanguage,
    uiLocale,
  );

  // Read-only language rail: previewing another language never changes the
  // profile, but a session started from the preview uses that language.
  const requested =
    typeof query.language === "string" ? query.language : null;
  const language =
    requested && isLanguageCode(requested) ? requested : profileLanguage;

  const languageLabel = isLanguageCode(language)
    ? CONTENT_LANGUAGE_ENGLISH_LABELS[language]
    : language;

  const [usage, sessions] = await Promise.all([
    getSpeakingUsage(context.user.id),
    listRecentSessions(context.user.id, 3),
  ]);
  const limits = getSpeakingLimits();
  const enabled = isSpeakingEnabled();
  const { shared, local } = getSpeakingScenarios(language);
  const catalogue = new Map(
    listSpeakingScenarios(language).map((scenario) => [scenario.id, scenario]),
  );

  const sessionQuotaLeft = Math.max(0, limits.sessionsPer24h - usage.sessions);
  const turnQuotaLeft = Math.max(0, limits.turnsPer24h - usage.turns);

  function labelFor(id: string): string {
    return copy.scenario[id]?.title ?? catalogue.get(id)?.title ?? id;
  }

  function descriptionFor(scenario: {
    id: string;
    archetype: string;
    goal: string;
  }): string {
    return (
      copy.archetype[scenario.archetype] ??
      copy.scenario[scenario.id]?.description ??
      scenario.goal
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-5 sm:px-6 lg:py-8">
      <section className="relative overflow-hidden rounded-3xl bg-exp-primary-container p-5 text-exp-on-primary-container sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="exp-pill bg-exp-surface-lowest/80 text-exp-on-surface">
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.kicker}
              </span>
              <span className="rounded-full bg-exp-inverse-surface/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide">
                {languageLabel} ·{" "}
                {context.user.curriculumLevel ?? context.user.cefrLevel ?? "A1"}
              </span>
              <span className="rounded-full bg-exp-inverse-surface/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide">
                {shared.length + local.length} modes
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {copy.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-exp-on-primary-container/85">
              {copy.intro}
            </p>
            <p className="mt-3 max-w-2xl text-[11px] font-semibold leading-5 text-exp-on-primary-container/70">
              {copy.hubDisclaimer}
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-2 rounded-2xl bg-exp-surface-lowest/85 p-3 text-exp-on-surface">
            <p className="text-xs font-extrabold">
              {sessionQuotaLeft} / {limits.sessionsPer24h}{" "}
              <span className="font-semibold text-exp-on-surface-variant">
                {copy.quotaSessions}
              </span>
            </p>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-exp-primary" aria-hidden="true" />
              <p className="text-xs font-extrabold">
                {turnQuotaLeft} / {limits.turnsPer24h}{" "}
                <span className="font-semibold text-exp-on-surface-variant">
                  {copy.quotaTurns}
                </span>
              </p>
            </div>
            <p className="flex items-center gap-1.5 text-[10px] font-semibold text-exp-on-surface-variant">
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              {limits.maxSessionMinutes} min · {limits.turnsPerSession} turn
            </p>
          </div>
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-exp-outline">
          <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
          {copy.language}
        </span>
        {LANGUAGE_CODES.map((code) => {
          const active = code === language;
          return (
            <Link
              key={code}
              href={`/${lang}/bicara?language=${code}`}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide transition-colors ${
                active
                  ? "bg-exp-primary text-exp-on-primary"
                  : "bg-exp-container-high text-exp-on-surface-variant hover:text-exp-on-surface"
              }`}
            >
              {code}
            </Link>
          );
        })}
      </section>

      {!enabled ? (
        <section className="rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-5">
          <p className="text-sm font-extrabold text-exp-on-surface">
            Ruang Bicara sedang istirahat.
          </p>
        </section>
      ) : (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-extrabold text-exp-on-surface">
              {speakingFill(copy.localModes, { language: languageLabel })}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {local.map((scenario) => (
                <article
                  key={scenario.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-exp-primary/30 bg-exp-surface-lowest p-4"
                >
                  <div>
                    <span className="exp-pill bg-exp-primary-container text-exp-on-primary-container">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      {scenario.archetype}
                    </span>
                    <h3 className="mt-2 text-lg font-extrabold text-exp-on-surface">
                      {scenario.title}
                    </h3>
                    <p className="mt-1 text-xs font-semibold leading-5 text-exp-on-surface-variant">
                      {descriptionFor(scenario)}
                    </p>
                  </div>
                  <StartSessionButton
                    lang={lang}
                    scenarioId={scenario.id}
                    language={language}
                    label={copy.start}
                    variant="ghost"
                  />
                </article>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-extrabold text-exp-on-surface">
              {copy.sharedModes}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {shared.map((scenario) => (
                <article
                  key={scenario.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-4"
                >
                  <div>
                    <span className="exp-pill bg-exp-container-high text-exp-on-surface">
                      {scenario.mode === "free" ? (
                        <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {scenario.mode === "free" ? "free" : scenario.archetype}
                    </span>
                    <h3 className="mt-2 text-lg font-extrabold text-exp-on-surface">
                      {labelFor(scenario.id)}
                    </h3>
                    <p className="mt-1 text-xs font-semibold leading-5 text-exp-on-surface-variant">
                      {descriptionFor(scenario)}
                    </p>
                  </div>
                  <StartSessionButton
                    lang={lang}
                    scenarioId={scenario.id}
                    language={language}
                    label={copy.start}
                    variant={scenario.mode === "free" ? "primary" : "ghost"}
                  />
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      <section className="rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-4">
        <h2 className="text-sm font-extrabold text-exp-on-surface">{copy.recent}</h2>
        {sessions.length === 0 ? (
          <p className="mt-2 text-xs font-semibold text-exp-on-surface-variant">
            {copy.emptyRecent}
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-exp-container-low px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-exp-on-surface">
                    {labelFor(session.scenarioId)}
                  </p>
                  <p className="text-[11px] font-semibold text-exp-on-surface-variant">
                    {new Date(session.startedAt).toLocaleDateString(locale)} ·{" "}
                    {session.language.toUpperCase()} · {session.turnCount}{" "}
                    {copy.summary.turns}
                  </p>
                </div>
                <Link
                  href={`/${lang}/bicara/${session.id}`}
                  className="rounded-lg bg-exp-primary-container px-3 py-1.5 text-[11px] font-extrabold text-exp-on-primary-container"
                >
                  {session.status === "ended" ? copy.open : copy.start}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-[11px] font-semibold leading-5 text-exp-on-surface-variant">
        {copy.honesty}
      </p>
    </div>
  );
}
