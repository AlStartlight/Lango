import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Lock,
  MapPinned,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Star,
} from "lucide-react";
import { getSessionContext } from "@/lib/auth/session";
import {
  isUiLocale,
  pickLocalizedText,
  resolveContentLanguage,
  toContentLanguage,
  toTextLocale,
} from "@/lib/i18n/locales";
import { findJejakCaseBySlug } from "@/lib/jejak/content";
import { getJejakCaseProgress } from "@/lib/jejak/progress";
import { StoryArtwork } from "@/components/expedition/art";
import { jejakCopy, pickJejakField } from "@/components/jejak/copy";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function JejakCasePage({
  params,
}: {
  params: Promise<{ lang: string; caseId: string }>;
}) {
  const { lang, caseId } = await params;
  const context = await getSessionContext();
  if (!context) redirect(`/${lang}/sign-in`);
  const uiLocale = isUiLocale(lang) ? lang : "en";
  const copy = jejakCopy(uiLocale);
  const language = resolveContentLanguage(context.user.targetLanguage, uiLocale);
  // URL `/{locale}/jejak/...` harus tetap membuka berkas untuk locale itu,
  // meskipun bahasa belajar profil pengguna berbeda.
  const caseItem =
    findJejakCaseBySlug(language, caseId) ??
    findJejakCaseBySlug(toContentLanguage(uiLocale), caseId);
  if (!caseItem) notFound();
  const textLocale = toTextLocale(uiLocale);
  const isJapaneseUi = textLocale === "ja";
  const progress = await getJejakCaseProgress(
    context.user.id,
    caseItem,
  );
  const caseTitle = pickLocalizedText(progress.titleTranslation, textLocale);
  const caseLogline = pickJejakField(
    { id: progress.logline, en: progress.loglineEn, ja: progress.loglineJa },
    textLocale,
  );
  const nextHref = !progress.completed && progress.nextScene
    ? `/${lang}/jejak/${progress.slug}/${progress.nextScene.slug}`
    : !progress.completed && progress.completedScenes >= progress.totalScenes
      ? `/${lang}/jejak/${progress.slug}/bukti`
      : null;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6 lg:py-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/${lang}/jejak`} className="exp-btn exp-btn-ghost">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {copy.title}
        </Link>
        <span className="exp-pill bg-exp-tertiary-fixed text-exp-on-tertiary-fixed">
          <MapPinned className="h-3.5 w-3.5" aria-hidden="true" />
          {copy.beta}
        </span>
      </div>

      <section className="exp-card overflow-hidden">
        <div className="min-h-64 sm:min-h-80">
          <StoryArtwork
            setting={`${progress.setting} night cafe`}
            worldId="ja-jejak"
            palette={progress.palette}
            variantSeed={progress.id}
            priority
            className="h-64 w-full sm:h-80"
          >
            <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-exp-inverse-surface/90 via-exp-inverse-surface/20 to-transparent p-4 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-exp-inverse-surface/80 px-2.5 py-1 text-[10px] font-extrabold text-exp-inverse-on-surface backdrop-blur">
                  {copy.caseFile} · {progress.level} {progress.framework}
                </span>
                <span className="rounded-full bg-exp-secondary-fixed px-2.5 py-1 text-[10px] font-extrabold text-exp-secondary">
                  {progress.estimatedMinutes} {copy.minutes}
                </span>
                {progress.completed ? (
                  <span className="flex items-center gap-1 rounded-full bg-exp-primary px-2.5 py-1 text-[10px] font-extrabold text-exp-on-primary">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    {copy.completed}
                  </span>
                ) : null}
              </div>
              {!isJapaneseUi ? (
                <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-exp-secondary-fixed">
                  {progress.nativeTitle}
                </p>
              ) : null}
              <h1 className="mt-1 text-2xl font-extrabold text-exp-surface-lowest drop-shadow sm:text-3xl">
                {caseTitle}
              </h1>
              <p className="mt-2 max-w-2xl text-[12px] font-semibold leading-relaxed text-exp-container-high">
                {caseLogline}
              </p>
            </div>
          </StoryArtwork>
        </div>
        <div className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-exp-on-surface-variant">
            <span className="rounded-full bg-exp-surface-low px-2.5 py-1">
              {progress.completedScenes}/{progress.totalScenes} {copy.scenes}
            </span>
            <span className="rounded-full bg-exp-surface-low px-2.5 py-1">
              {progress.collectedClues.length} {copy.clues}
            </span>
            <span className="rounded-full bg-exp-surface-low px-2.5 py-1">
              {progress.evidence.filter((item) => item.collected).length}{" "}
              {copy.evidence}
            </span>
            <span className="rounded-full bg-exp-surface-low px-2.5 py-1">
              <Star className="mr-1 inline h-3 w-3 text-exp-secondary" aria-hidden="true" />
              {progress.stars} {copy.stars}
            </span>
          </div>
          <div className="exp-progress">
            <span style={{ width: `${progress.progressPercent}%` }} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {nextHref ? (
              <Link href={nextHref} className="exp-btn exp-btn-primary">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                {progress.completedScenes > 0 ? copy.continueFile : copy.startFile}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : null}
            {progress.completed ? (
              <Link
                href={`/${lang}/jejak/arsip`}
                className="exp-btn exp-btn-amber"
              >
                <Star className="h-4 w-4" aria-hidden="true" />
                {copy.archive}
              </Link>
            ) : progress.completedScenes >= progress.totalScenes ? (
              <Link
                href={`/${lang}/jejak/${progress.slug}/bukti`}
                className="exp-btn exp-btn-amber"
              >
                <ScrollText className="h-4 w-4" aria-hidden="true" />
                {copy.evidenceBoard}
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <section className="exp-card p-4 sm:p-5">
          <h2 className="text-[16px] font-extrabold">{copy.caseFile}</h2>
          <div className="mt-4 flex flex-col gap-4">
            {progress.chapters.map((chapter) => (
              <div key={chapter.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-exp-outline">
                      {copy.chapter} {chapter.chapterNo}
                      {!isJapaneseUi ? ` · ${chapter.nativeTitle}` : ""}
                    </p>
                    <h3 className="text-sm font-extrabold">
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
                    const className = `flex min-h-11 items-center gap-2.5 rounded-xl border px-3 py-2 ${
                      scene.completed
                        ? "border-exp-primary/20 bg-exp-primary-fixed/20"
                        : scene.locked
                          ? "border-exp-container-high bg-exp-surface-low/60 opacity-70"
                          : "border-exp-container-high bg-exp-surface-lowest hover:bg-exp-container"
                    }`;
                    const content = (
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
                        {content}
                      </div>
                    ) : (
                      <Link
                        key={scene.id}
                        href={`/${lang}/jejak/${progress.slug}/${scene.slug}`}
                        className={className}
                      >
                        {content}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className="exp-card p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <ShieldAlert className="h-4 w-4 text-exp-secondary" aria-hidden="true" />
              {copy.contentWarning}
            </h2>
            <p className="mt-2 text-[11px] font-medium leading-relaxed text-exp-on-surface-variant">
              {pickLocalizedText(progress.contentWarning, textLocale)}
            </p>
          </section>

          <section className="exp-card p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-sm font-extrabold">
              <Sparkles className="h-4 w-4 text-exp-tertiary" aria-hidden="true" />
              {copy.deduction}
            </h2>
            <p className="mt-1 text-[11px] font-medium leading-snug text-exp-on-surface-variant">
              {copy.deductionIntro}
            </p>
            {progress.completed ? (
              <Link
                href={`/${lang}/jejak/arsip`}
                className="exp-btn exp-btn-primary mt-3 min-h-9 px-3 py-1.5 text-[11px]"
              >
                {copy.archive}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : progress.completedScenes >= progress.totalScenes ? (
              <Link
                href={`/${lang}/jejak/${progress.slug}/bukti`}
                className="exp-btn exp-btn-primary mt-3 min-h-9 px-3 py-1.5 text-[11px]"
              >
                {copy.evidenceBoard}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <p className="mt-2 flex items-start gap-1.5 text-[10px] font-semibold text-exp-outline">
                <Clock className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                {copy.finishAllScenes}
              </p>
            )}
          </section>

          <section className="exp-card p-4 sm:p-5">
            <h2 className="text-sm font-extrabold">{copy.evidence}</h2>
            <div className="mt-2 flex flex-col gap-1.5">
              {progress.evidence.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-lg px-2.5 py-2 text-[11px] font-semibold ${
                    item.collected
                      ? "bg-exp-surface-low text-exp-on-surface-variant"
                      : "bg-exp-surface-low/50 text-exp-outline"
                  }`}
                >
                  {item.collected
                    ? pickJejakField(
                        { id: item.title, en: item.titleEn, ja: item.titleJa },
                        textLocale,
                      )
                    : copy.locked}
                </div>
              ))}
            </div>
          </section>

          <p className="px-1 text-[10px] font-medium leading-snug text-exp-outline">
            {copy.reviewNote}
          </p>
        </div>
      </div>
    </div>
  );
}
