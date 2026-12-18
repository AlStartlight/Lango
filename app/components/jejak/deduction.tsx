"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  GripVertical,
  RotateCcw,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import type { JejakCaseDto } from "@/lib/jejak/content";
import { pickLocalizedText, toTextLocale } from "@/lib/i18n/locales";
import { pickJejakField, type JejakCopy } from "./copy";

interface DeductionResult {
  correct: boolean;
  stars: number;
  explanation: string;
  xpEarned: number;
  caseCompleted: boolean;
}

export function JejakDeduction({
  caseFile,
  copy,
  lang,
}: {
  caseFile: JejakCaseDto;
  copy: JejakCopy;
  lang: string;
}) {
  const [timeline, setTimeline] = useState<string[]>([]);
  const [keyEvidence, setKeyEvidence] = useState<string[]>([]);
  const [optionId, setOptionId] = useState<string | null>(null);
  const [result, setResult] = useState<DeductionResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const textLocale = toTextLocale(lang);
  const evidenceTitle = (item: {
    title: string;
    titleEn?: string;
    titleJa?: string;
  }) => pickJejakField({ id: item.title, en: item.titleEn, ja: item.titleJa }, textLocale);
  const summary = pickJejakField(
    { id: caseFile.logline, en: caseFile.loglineEn, ja: caseFile.loglineJa },
    textLocale,
  );

  const evidenceById = new Map(caseFile.evidence.map((item) => [item.id, item]));
  const timelineEvidence = timeline
    .map((id) => evidenceById.get(id))
    .filter(Boolean);
  const canSubmit =
    timeline.length === caseFile.evidence.length &&
    keyEvidence.length === 2 &&
    Boolean(optionId) &&
    !saving;

  const toggleTimeline = (id: string) => {
    if (result) return;
    setTimeline((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  };

  const toggleKey = (id: string) => {
    if (result) return;
    setKeyEvidence((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 2) {
        setNotice(copy.keyEvidenceHint);
        return current;
      }
      return [...current, id];
    });
  };

  const submit = async () => {
    if (!canSubmit) return;
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/v1/jejak/deduction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: caseFile.id,
          optionId,
          evidenceIds: keyEvidence,
          timeline,
          explanationLocale: textLocale,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.data) {
        throw new Error(copy.deductionSaveError);
      }
      setResult(payload.data as DeductionResult);
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : copy.deductionSaveError);
    } finally {
      setSaving(false);
    }
  };

  const retry = () => {
    setResult(null);
    setOptionId(null);
    setNotice(null);
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6 sm:px-6 lg:py-9">
      <div>
        <span className="exp-pill bg-exp-tertiary-fixed text-exp-on-tertiary-fixed">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {copy.deduction}
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {copy.evidenceBoard}
        </h1>
        <p className="mt-1 max-w-2xl text-sm font-medium text-exp-on-surface-variant">
          {copy.deductionIntro}
        </p>
      </div>

      {result?.correct ? (
        <section className="exp-card p-6 sm:p-8">
          <div className="mx-auto max-w-xl text-center">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-exp-primary-fixed text-exp-primary">
              <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
            </span>
            <p className="mt-4 text-[10px] font-extrabold uppercase tracking-[0.14em] text-exp-outline">
              {copy.caseComplete}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold">{copy.deductionCorrect}</h2>
            <div className="mt-3 flex items-center justify-center gap-1">
              {[1, 2, 3].map((star) => (
                <Star
                  key={star}
                  className={`h-7 w-7 ${
                    star <= result.stars
                      ? "fill-exp-secondary text-exp-secondary"
                      : "text-exp-container-high"
                  }`}
                  aria-hidden="true"
                />
              ))}
              <span className="ml-1 text-sm font-extrabold">
                {result.stars}/3 {copy.stars}
              </span>
            </div>
            <p className="mt-3 text-sm font-medium leading-relaxed text-exp-on-surface-variant">
              {result.explanation}
            </p>
            {result.xpEarned > 0 ? (
              <p className="mt-2 text-sm font-extrabold text-exp-primary">
                +{result.xpEarned} XP
              </p>
            ) : null}
            <p className="mt-2 text-[11px] font-semibold text-exp-outline">
              {copy.caseCompleteBody}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link
                href={`/${lang}/jejak/arsip`}
                className="exp-btn exp-btn-primary"
              >
                {copy.archive}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href={`/${lang}/jejak`} className="exp-btn exp-btn-ghost">
                {copy.backToJejak}
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <>
          {result && !result.correct ? (
            <div className="rounded-2xl border border-exp-error/30 bg-exp-error/5 p-4">
              <p className="flex items-center gap-1.5 text-sm font-extrabold text-exp-error">
                <X className="h-4 w-4" aria-hidden="true" />
                {copy.deductionWrong}
              </p>
              <p className="mt-1 text-[12px] font-medium leading-relaxed text-exp-on-surface-variant">
                {result.explanation}
              </p>
              <button
                type="button"
                onClick={retry}
                className="exp-btn exp-btn-primary mt-3 min-h-9 px-3 py-1.5 text-[11px]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.retry}
              </button>
            </div>
          ) : null}

          <section className="exp-card p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-extrabold">{copy.timeline}</h2>
                <p className="mt-1 text-[11px] font-semibold text-exp-on-surface-variant">
                  {copy.timelineHint}
                </p>
              </div>
              <span className="exp-pill bg-exp-surface-low text-exp-on-surface-variant">
                {timeline.length}/{caseFile.evidence.length}
              </span>
            </div>

            <div className="mt-3 min-h-16 rounded-xl border-2 border-dashed border-exp-container-high bg-exp-surface-low p-2">
              {timelineEvidence.length === 0 ? (
                <p className="px-1 py-3 text-[11px] font-semibold text-exp-outline">
                  {copy.timelineHint}
                </p>
              ) : (
                <ol className="flex flex-col gap-1.5">
                  {timelineEvidence.map((item, index) => {
                    if (!item) return null;
                    return (
                      <li
                        key={item.id}
                        className="flex items-center gap-2 rounded-lg bg-exp-surface-lowest px-2.5 py-2"
                      >
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-exp-primary text-[10px] font-extrabold text-exp-on-primary">
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[12px] font-extrabold">
                          {evidenceTitle(item)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {caseFile.evidence.map((item) => {
                const chosen = timeline.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleTimeline(item.id)}
                    disabled={Boolean(result)}
                    aria-pressed={chosen}
                    className={`flex min-h-16 items-start gap-2 rounded-xl border p-2.5 text-left transition-colors ${
                      chosen
                        ? "border-exp-primary bg-exp-primary-fixed/30"
                        : "border-exp-container-high bg-exp-surface-lowest hover:bg-exp-container"
                    } disabled:opacity-60`}
                  >
                    <GripVertical
                      className="mt-0.5 h-4 w-4 shrink-0 text-exp-outline"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block text-[12px] font-extrabold">
                        {evidenceTitle(item)}
                      </span>
                      <span className="mt-0.5 block text-[10px] font-medium leading-snug text-exp-on-surface-variant">
                        {pickLocalizedText(item.body, textLocale)}
                      </span>
                    </span>
                    {chosen ? (
                      <Check
                        className="ml-auto h-4 w-4 shrink-0 text-exp-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="exp-card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-extrabold">{copy.keyEvidence}</h2>
                <span className="exp-pill bg-exp-surface-low text-exp-on-surface-variant">
                  {keyEvidence.length}/2
                </span>
              </div>
              <p className="mt-1 text-[11px] font-semibold text-exp-on-surface-variant">
                {copy.keyEvidenceHint}
              </p>
              <div className="mt-3 flex flex-col gap-1.5">
                {caseFile.evidence.map((item) => {
                  const chosen = keyEvidence.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleKey(item.id)}
                      disabled={Boolean(result)}
                      aria-pressed={chosen}
                      className={`flex min-h-10 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] font-extrabold transition-colors ${
                        chosen
                          ? "bg-exp-secondary-fixed text-exp-secondary"
                          : "bg-exp-surface-low text-exp-on-surface-variant hover:bg-exp-container"
                      } disabled:opacity-60`}
                    >
                      {evidenceTitle(item)}
                      {chosen ? (
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="exp-card p-4 sm:p-5">
              <h2 className="text-[16px] font-extrabold">{copy.conclusion}</h2>
              <p className="mt-1 text-[11px] font-semibold text-exp-on-surface-variant">
                {summary}
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {caseFile.deductionOptions.map((option, index) => {
                  const selected = optionId === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setOptionId(option.id)}
                      disabled={Boolean(result)}
                      aria-pressed={selected}
                      className={`exp-answer flex min-h-12 items-start gap-2.5 px-3 py-2.5 text-left ${
                        selected ? "exp-answer-selected" : ""
                      } disabled:opacity-60`}
                    >
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-exp-container text-[10px] font-extrabold text-exp-on-surface-variant">
                        {index + 1}
                      </span>
                      <span className="text-[12px] font-extrabold">{option.text}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-semibold text-exp-outline">
              {copy.finishAllScenes}
            </p>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={!canSubmit}
              className="exp-btn exp-btn-primary"
            >
              {saving ? "…" : copy.submitDeduction}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {notice ? (
            <p className="text-[11px] font-semibold text-exp-error" role="alert">
              {notice}
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
