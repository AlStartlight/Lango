import Link from "next/link";
import { GraduationCap, Info } from "lucide-react";
import { LanguageRail } from "@/components/expedition/language-rail";
import type { ExpeditionCopy } from "@/components/expedition/copy";

export interface CambridgeStageOption {
  id: string;
  label: string;
  cefr: string;
  stageRange: string;
}

export interface CambridgeStageView {
  label: string;
  cefr: string;
  stageRange: string;
  summary: string;
  assessment: string;
  strands: Array<{ id: string; label: string; objective: string }>;
}

/**
 * Server-rendered Cambridge pathway selector for `/practice`. The UI locale
 * stays in the route; the content language and the Cambridge stage are
 * read-only query selectors that never mutate the learner's profile.
 */
export function CambridgePathwayPanel({
  lang,
  copy,
  languageCode,
  languageLabel,
  stages,
  activeStageId,
  stage,
  focus,
  official,
  syllabus,
  scriptNote,
  disclaimer,
}: {
  lang: string;
  copy: ExpeditionCopy;
  languageCode: string;
  languageLabel: string;
  stages: CambridgeStageOption[];
  activeStageId: string;
  stage: CambridgeStageView;
  focus: string;
  official: boolean;
  syllabus: string;
  scriptNote?: string;
  disclaimer: string;
}) {
  return (
    <section
      className="exp-card flex flex-col gap-4 p-4 sm:p-5"
      aria-labelledby="cambridge-pathway-title"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-exp-primary-fixed text-exp-primary">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="cambridge-pathway-title"
                className="text-base font-extrabold sm:text-lg"
              >
                {copy.cambridgeTitle}
              </h2>
              <span className="exp-pill bg-exp-tertiary-fixed px-2.5 py-1 text-[9px] text-exp-on-tertiary-fixed">
                {stage.cefr} · {stage.label}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-medium leading-4 text-exp-on-surface-variant">
              {copy.cambridgeSubtitle}
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-extrabold ${
            official
              ? "bg-exp-primary/10 text-exp-primary"
              : "bg-exp-container-high text-exp-on-surface-variant"
          }`}
        >
          {official ? copy.cambridgeOfficial : copy.cambridgeAligned}
        </span>
      </div>

      <LanguageRail
        active={languageCode}
        label={copy.targetLanguage}
        hrefFor={(code) =>
          `/${lang}/practice?language=${code}&stage=${activeStageId}`
        }
      />

      <div
        className="flex snap-x items-center gap-2 overflow-x-auto pb-1.5 exp-scroll-hide"
        aria-label={copy.cambridgeStage}
      >
        <span className="shrink-0 pr-1 text-[10px] font-extrabold uppercase tracking-wide text-exp-outline">
          {copy.cambridgeStage}
        </span>
        {stages.map((option) => {
          const active = option.id === activeStageId;
          return (
            <Link
              key={option.id}
              href={`/${lang}/practice?language=${languageCode}&stage=${option.id}`}
              prefetch={false}
              aria-current={active ? "step" : undefined}
              className={`inline-flex min-h-11 shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[11px] font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-exp-primary ${
                active
                  ? "bg-exp-primary text-exp-on-primary shadow-[0_2px_0_var(--exp-primary)]"
                  : "bg-exp-surface-lowest text-exp-on-surface-variant hover:bg-exp-container"
              }`}
            >
              {option.cefr}
              <span className="text-[9px] font-bold opacity-70">
                {option.label}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <div className="flex flex-col gap-2 md:col-span-2">
          <p className="text-[9px] font-extrabold uppercase tracking-wider text-exp-outline">
            {stage.stageRange}
          </p>
          <p className="text-[11px] font-medium leading-5 text-exp-on-surface">
            {stage.summary}
          </p>
          <div className="rounded-xl bg-exp-surface-low p-3">
            <p className="text-[9px] font-extrabold uppercase tracking-wider text-exp-outline">
              {copy.cambridgeFocus} · {languageLabel}
            </p>
            <p className="mt-1 text-[11px] font-semibold leading-5">{focus}</p>
            {scriptNote ? (
              <p className="mt-1.5 text-[10px] leading-4 text-exp-on-surface-variant">
                {scriptNote}
              </p>
            ) : null}
          </div>
          <p className="text-[10px] leading-4 text-exp-on-surface-variant">
            <span className="font-extrabold text-exp-on-surface">
              {copy.cambridgeSyllabus}:
            </span>{" "}
            {syllabus}
          </p>
        </div>

        <div className="flex flex-col gap-2 md:col-span-3">
          <p className="text-[10px] font-extrabold uppercase tracking-wide text-exp-on-surface-variant">
            {copy.cambridgeObjectives}
          </p>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {stage.strands.map((strand) => (
              <li
                key={strand.id}
                className="rounded-xl bg-exp-surface-lowest p-3 shadow-sm ring-1 ring-exp-container-high"
              >
                <p className="text-[9px] font-extrabold uppercase tracking-wider text-exp-primary">
                  {strand.label}
                </p>
                <p className="mt-1 text-[11px] font-medium leading-4 text-exp-on-surface-variant">
                  {strand.objective}
                </p>
              </li>
            ))}
          </ul>
          <p className="text-[10px] font-semibold leading-4 text-exp-on-surface-variant">
            <span className="font-extrabold text-exp-on-surface">
              {copy.cambridgeAssessment}:
            </span>{" "}
            {stage.assessment}
          </p>
        </div>
      </div>

      <details className="rounded-xl bg-exp-surface-low px-3 py-2">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[10px] font-extrabold text-exp-on-surface-variant">
          <Info className="h-3.5 w-3.5 text-exp-primary" aria-hidden="true" />
          {copy.cambridgeDisclaimerTitle}
        </summary>
        <p className="mt-1.5 text-[10px] leading-4 text-exp-on-surface-variant">
          {disclaimer}
        </p>
      </details>
    </section>
  );
}
