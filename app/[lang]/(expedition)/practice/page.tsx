import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import {
  CONTENT_LANGUAGE_LABELS,
  isLanguageCode,
  isUiLocale,
  pickLocalizedText,
  resolveContentLanguage,
  type LanguageCode,
} from "@/lib/i18n/locales";
import {
  getCambridgeLanguage,
  getCambridgePathway,
  getCambridgeStageById,
  getCambridgeStageByTier,
  isCambridgeStageId,
  tierForCurriculumLevel,
} from "@/lib/curriculum/cambridge";
import { getPracticeSet } from "@/lib/story/expedition";
import { CambridgePathwayPanel } from "@/components/expedition/cambridge-pathway";
import { expeditionCopy } from "@/components/expedition/copy";
import { PracticeQuiz } from "@/components/story/practice-quiz";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function PracticePage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ language?: string; stage?: string }>;
}) {
  const { lang } = await params;
  const query = await searchParams;
  const context = await getSessionContext();
  if (!context) redirect(`/${lang}/sign-in`);

  const uiLocale = isUiLocale(lang) ? lang : "en";
  const copy = expeditionCopy(uiLocale);
  const requestedLanguage =
    query.language && isLanguageCode(query.language) ? query.language : null;
  const language =
    requestedLanguage ??
    resolveContentLanguage(context.user.targetLanguage, uiLocale);
  const profileLanguage: LanguageCode = isLanguageCode(context.user.targetLanguage)
    ? context.user.targetLanguage
    : language;

  const pathway = getCambridgePathway();
  const pack = getCambridgeLanguage(language);
  const defaultTier = tierForCurriculumLevel(
    context.user.curriculumLevel ?? context.user.cefrLevel,
    language,
    profileLanguage,
  );
  const stage =
    (query.stage && isCambridgeStageId(query.stage)
      ? getCambridgeStageById(query.stage)
      : null) ?? getCambridgeStageByTier(defaultTier);

  if (!pack || !stage) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <div className="exp-card flex flex-col items-center gap-3 p-10 text-center">
          <h1 className="text-xl font-extrabold">{copy.noQuestions}</h1>
          <p className="max-w-md text-sm text-exp-on-surface-variant">
            {copy.noQuestionsBody}
          </p>
        </div>
      </div>
    );
  }

  const questions = await getPracticeSet(context.user, language, stage.tier);
  const languageLabel = CONTENT_LANGUAGE_LABELS[language];

  return (
    <>
      <div className="mx-auto w-full max-w-5xl px-4 pt-5 sm:px-6 lg:pt-8">
        <CambridgePathwayPanel
          lang={lang}
          copy={copy}
          languageCode={language}
          languageLabel={languageLabel}
          stages={pathway.stages.map((entry) => ({
            id: entry.id,
            label: entry.label,
            cefr: entry.cefr,
            stageRange: entry.stageRange,
          }))}
          activeStageId={stage.id}
          stage={{
            label: stage.label,
            cefr: stage.cefr,
            stageRange: stage.stageRange,
            summary: pickLocalizedText(stage.summary, uiLocale),
            assessment: pickLocalizedText(stage.assessment, uiLocale),
            strands: stage.strands.map((strand) => ({
              id: strand.id,
              label: pickLocalizedText(strand.label, uiLocale),
              objective: pickLocalizedText(strand.objective, uiLocale),
            })),
          }}
          focus={pickLocalizedText(
            pack.stages[stage.tier]?.focus ?? stage.summary,
            uiLocale,
          )}
          official={pack.official}
          syllabus={pickLocalizedText(pack.syllabus, uiLocale)}
          scriptNote={
            pack.scriptNote
              ? pickLocalizedText(pack.scriptNote, uiLocale)
              : undefined
          }
          disclaimer={pickLocalizedText(pathway.disclaimer, uiLocale)}
        />
      </div>
      <PracticeQuiz
        key={`${language}-${stage.id}`}
        lang={lang}
        locale={uiLocale}
        languageCode={language}
        questions={questions}
        levelLabel={`${stage.cefr} · ${stage.label}`}
      />
    </>
  );
}
