import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Flame,
  Heart,
  Lock,
  MapPinned,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Star,
  Target,
  Zap,
} from "lucide-react";
import { getSessionContext } from "@/lib/auth/session";
import {
  isUiLocale,
  pickLocalizedText,
  resolveContentLanguage,
  toContentLanguage,
  toTextLocale,
} from "@/lib/i18n/locales";
import { findJejakCaseForLanguage } from "@/lib/jejak/content";
import { getJejakHub } from "@/lib/jejak/progress";
import { StoryArtwork } from "@/components/expedition/art";
import { jejakCopy, pickJejakField } from "@/components/jejak/copy";
import { JejakQuestList } from "@/components/jejak/quest-list";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function JejakPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const context = await getSessionContext();
  if (!context) redirect(`/${lang}/sign-in`);
  const uiLocale = isUiLocale(lang) ? lang : "en";
  const copy = jejakCopy(uiLocale);
  const preferredLanguage = resolveContentLanguage(
    context.user.targetLanguage,
    uiLocale,
  );
  const routeLanguage = toContentLanguage(uiLocale);
  const language = findJejakCaseForLanguage(preferredLanguage)
    ? preferredLanguage
    : routeLanguage;
  const textLocale = toTextLocale(uiLocale);
  const isJapaneseUi = textLocale === "ja";
  const data = await getJejakHub({
    userId: context.user.id,
    language,
    timezone: context.user.timezone,
    goalMinutes: context.user.dailyGoalMinutes,
  });
  const active = data.case;
  const activeTitle = active
    ? pickLocalizedText(active.titleTranslation, textLocale)
    : undefined;
  const activeLogline = active
    ? pickJejakField(
        { id: active.logline, en: active.loglineEn, ja: active.loglineJa },
        textLocale,
      )
    : undefined;
  const nextHref =
    active?.nextScene
      ? `/${lang}/jejak/${active.slug}/${active.nextScene.slug}`
      : active && active.completedScenes >= active.totalScenes
        ? `/${lang}/jejak/${active.slug}/bukti`
        : null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 lg:py-9">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="exp-pill bg-exp-tertiary-fixed text-exp-on-tertiary-fixed">
            <MapPinned className="h-3.5 w-3.5" aria-hidden="true" />
            {copy.beta}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {copy.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm font-medium text-exp-on-surface-variant">
            {copy.tagline}
          </p>
        </div>
        <Link href={`/${lang}/learn`} className="exp-btn exp-btn-ghost">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {copy.backToMap}
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatCard
          icon={<Heart className="h-4 w-4 text-exp-error" aria-hidden="true" />}
          label={copy.hearts}
          value={`${data.hearts.hearts}/${data.hearts.max}`}
        />
        <StatCard
          icon={<Flame className="h-4 w-4 text-exp-secondary" aria-hidden="true" />}
          label={copy.streak}
          value={`${data.stats.streak}`}
        />
        <StatCard
          icon={<Zap className="h-4 w-4 text-exp-primary" aria-hidden="true" />}
          label={copy.xp}
          value={data.stats.xpTotal.toLocaleString("en-US")}
        />
        <StatCard
          icon={<Target className="h-4 w-4 text-exp-tertiary" aria-hidden="true" />}
          label={copy.level}
          value={`${data.stats.level}`}
        />
      </div>

      {active ? (
        <>
          <section className="exp-card overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="min-h-56 lg:min-h-72">
                <StoryArtwork
                  setting={`${active.setting} night cafe`}
                  worldId="ja-jejak"
                  palette={active.palette}
                  variantSeed={active.id}
                  priority
                  className="h-56 w-full sm:h-72"
                >
                  <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-exp-inverse-surface/80 via-exp-inverse-surface/10 to-transparent p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-exp-inverse-surface/80 px-2.5 py-1 text-[10px] font-extrabold text-exp-inverse-on-surface backdrop-blur">
                        {copy.caseFile} · {active.level} {active.framework}
                      </span>
                      {active.completed ? (
                        <span className="flex items-center gap-1 rounded-full bg-exp-primary px-2.5 py-1 text-[10px] font-extrabold text-exp-on-primary">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          {copy.completed}
                        </span>
                      ) : null}
                    </div>
                    <div>
                      {!isJapaneseUi ? (
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-exp-secondary-fixed">
                          {active.nativeTitle}
                        </p>
                      ) : null}
                      <h2 className="mt-1 text-2xl font-extrabold text-exp-surface-lowest drop-shadow sm:text-3xl">
                        {activeTitle}
                      </h2>
                      <p className="mt-1 line-clamp-2 max-w-md text-[12px] font-semibold text-exp-container-high">
                        {activeLogline}
                      </p>
                    </div>
                  </div>
                </StoryArtwork>
              </div>
              <div className="flex flex-col justify-between gap-4 p-4 sm:p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-exp-outline">
                      {copy.activeFile}
                    </span>
                    <span className="text-[10px] font-extrabold text-exp-primary">
                      {active.completedScenes}/{active.totalScenes} {copy.scenes}
                    </span>
                  </div>
                  <div className="exp-progress mt-2">
                    <span style={{ width: `${active.progressPercent}%` }} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-bold text-exp-on-surface-variant">
                    <span className="rounded-full bg-exp-surface-low px-2.5 py-1">
                      {active.estimatedMinutes} {copy.minutes}
                    </span>
                    <span className="rounded-full bg-exp-surface-low px-2.5 py-1">
                      {active.collectedClues.length} {copy.clues}
                    </span>
                    <span className="rounded-full bg-exp-surface-low px-2.5 py-1">
                      {active.evidence.filter((item) => item.collected).length}{" "}
                      {copy.evidence}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-exp-secondary-fixed bg-exp-secondary-fixed/30 p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-exp-secondary">
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    {copy.contentWarning}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold leading-snug text-exp-on-surface-variant">
                    {pickLocalizedText(active.contentWarning, textLocale)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {active.completed ? (
                    <Link
                      href={`/${lang}/jejak/arsip`}
                      className="exp-btn exp-btn-primary"
                    >
                      <ScrollText className="h-4 w-4" aria-hidden="true" />
                      {copy.archive}
                    </Link>
                  ) : nextHref ? (
                    <Link href={nextHref} className="exp-btn exp-btn-primary">
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                      {active.completedScenes > 0 ? copy.continueFile : copy.startFile}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : null}
                  <Link
                    href={`/${lang}/jejak/${active.slug}`}
                    className="exp-btn exp-btn-ghost"
                  >
                    {copy.openCase}
                  </Link>
                </div>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.35fr_0.65fr]">
            <section className="exp-card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-[16px] font-extrabold">
                  <MapPinned className="h-4 w-4 text-exp-primary" aria-hidden="true" />
                  {copy.caseFile}
                </h2>
                <span className="exp-pill bg-exp-surface-low text-exp-on-surface-variant">
                  {active.chapters.length} {copy.chapters}
                </span>
              </div>
              <div className="mt-4 flex flex-col gap-4">
                {active.chapters.map((chapter) => (
                  <div key={chapter.id}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-exp-outline">
                          {copy.chapter} {chapter.chapterNo}
                          {!isJapaneseUi ? ` · ${chapter.nativeTitle}` : ""}
                        </p>
                        <h3 className="mt-0.5 text-sm font-extrabold">
                          {pickJejakField(
                            {
                              id: chapter.title,
                              en: chapter.titleEn,
                              ja: chapter.nativeTitle,
                            },
                            textLocale,
                          )}
                        </h3>
                      </div>
                      <span className="text-[10px] font-extrabold text-exp-on-surface-variant">
                        {chapter.completed}/{chapter.total}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-medium leading-snug text-exp-on-surface-variant">
                      {pickJejakField(
                        {
                          id: chapter.summary,
                          en: chapter.summaryEn,
                          ja: chapter.summaryJa,
                        },
                        textLocale,
                      )}
                    </p>
                    <div className="mt-2 flex flex-col gap-1.5">
                      {chapter.scenes.map((scene) => {
                        const href = `/${lang}/jejak/${active.slug}/${scene.slug}`;
                        const className = `flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                          scene.completed
                            ? "border-exp-primary/20 bg-exp-primary-fixed/20"
                            : scene.locked
                              ? "border-exp-container-high bg-exp-surface-low/60 opacity-70"
                              : "border-exp-container-high bg-exp-surface-lowest hover:bg-exp-container"
                        }`;
                        const body = (
                          <>
                            <span
                              className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-extrabold ${
                                scene.completed
                                  ? "bg-exp-primary text-exp-on-primary"
                                  : scene.locked
                                    ? "bg-exp-container-high text-exp-on-surface-variant"
                                    : "bg-exp-secondary-fixed text-exp-secondary"
                              }`}
                            >
                              {scene.completed ? (
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : scene.locked ? (
                                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                scene.sceneNo
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[12px] font-extrabold">
                                {pickJejakField(
                                  {
                                    id: scene.title,
                                    en: scene.titleEn,
                                    ja: scene.nativeTitle,
                                  },
                                  textLocale,
                                )}
                              </span>
                              <span className="block truncate text-[10px] font-semibold text-exp-on-surface-variant">
                                {isJapaneseUi ? "" : `${scene.nativeTitle} · `}
                                {scene.estimatedMinutes} {copy.minutes}
                              </span>
                            </span>
                            {scene.locked ? (
                              <span className="shrink-0 text-[9px] font-extrabold uppercase tracking-wide text-exp-outline">
                                {copy.locked}
                              </span>
                            ) : (
                              <ArrowRight
                                className="h-3.5 w-3.5 shrink-0 text-exp-primary"
                                aria-hidden="true"
                              />
                            )}
                          </>
                        );
                        return scene.locked ? (
                          <div key={scene.id} className={className} aria-disabled="true">
                            {body}
                          </div>
                        ) : (
                          <Link key={scene.id} href={href} className={className}>
                            {body}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl bg-exp-surface-low p-3">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide text-exp-primary">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {copy.deduction}
                </p>
                <p className="mt-1 text-[11px] font-medium leading-snug text-exp-on-surface-variant">
                  {copy.deductionIntro}
                </p>
                {active.completedScenes >= active.totalScenes ? (
                  <Link
                    href={`/${lang}/jejak/${active.slug}/bukti`}
                    className="exp-btn exp-btn-primary mt-2 min-h-9 px-3 py-1.5 text-[11px]"
                  >
                    {copy.evidenceBoard}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <p className="mt-1 text-[10px] font-semibold text-exp-outline">
                    {copy.finishAllScenes}
                  </p>
                )}
              </div>
            </section>

            <div className="flex flex-col gap-4">
              <JejakQuestList quests={data.quests} copy={copy} />

              <section className="exp-card p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-[16px] font-extrabold">
                    <Star className="h-4 w-4 text-exp-secondary" aria-hidden="true" />
                    {copy.archive}
                  </h2>
                  <Link
                    href={`/${lang}/jejak/arsip`}
                    className="text-[10px] font-extrabold text-exp-primary hover:underline"
                  >
                    {copy.openFile}
                  </Link>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <ArchiveMetric
                    value={data.archive.completedCases}
                    label={copy.caseFile}
                  />
                  <ArchiveMetric value={data.archive.stars} label={copy.stars} />
                  <ArchiveMetric value={data.archive.clues} label={copy.clues} />
                </div>
              </section>

              <section className="exp-card p-4 sm:p-5">
                <h2 className="flex items-center gap-2 text-[16px] font-extrabold">
                  <MapPinned className="h-4 w-4 text-exp-tertiary" aria-hidden="true" />
                  {copy.availability}
                </h2>
                <ul className="mt-3 flex flex-col gap-1.5">
                  {data.availability.map((item) => (
                    <li
                      key={item.code}
                      className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                        item.code === language
                          ? "bg-exp-primary-fixed/40 text-exp-primary"
                          : "bg-exp-surface-low text-exp-on-surface-variant"
                      }`}
                    >
                      <span>
                        {item.label}{" "}
                        <span className="text-[9px] font-semibold uppercase text-exp-outline">
                          {item.code}
                        </span>
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                          item.available
                            ? "bg-exp-primary text-exp-on-primary"
                            : "bg-exp-container-high text-exp-outline"
                        }`}
                      >
                        {item.available ? copy.available : copy.comingSoon}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[10px] font-medium leading-snug text-exp-outline">
                  {copy.reviewNote}
                </p>
              </section>
            </div>
          </div>
        </>
      ) : (
        <section className="exp-card p-6 sm:p-8">
          <div className="mx-auto max-w-xl text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-exp-secondary-fixed text-exp-secondary">
              <ScrollText className="h-8 w-8" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-xl font-extrabold">
              {language === "ja" ? copy.noArchive : copy.pilotUnavailable}
            </h2>
            <p className="mt-2 text-sm font-medium text-exp-on-surface-variant">
              {language === "ja" ? copy.noArchiveBody : copy.pilotUnavailable}
            </p>
            <p className="mt-3 text-[11px] font-semibold text-exp-outline">
              {copy.reviewNote}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link href={`/${lang}/profile`} className="exp-btn exp-btn-primary">
                {copy.changeLanguage}
              </Link>
              <Link href={`/${lang}/learn`} className="exp-btn exp-btn-ghost">
                {copy.backToMap}
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="exp-card flex items-center gap-2.5 px-3 py-2.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-exp-surface-low">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-[9px] font-extrabold uppercase tracking-wide text-exp-outline">
          {label}
        </span>
        <span className="block truncate text-sm font-extrabold">{value}</span>
      </span>
    </div>
  );
}

function ArchiveMetric({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-xl bg-exp-surface-low px-2 py-2 text-center">
      <p className="text-lg font-extrabold text-exp-primary">{value}</p>
      <p className="truncate text-[9px] font-extrabold uppercase tracking-wide text-exp-outline">
        {label}
      </p>
    </div>
  );
}
