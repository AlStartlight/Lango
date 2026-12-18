"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Heart,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import type { JejakSceneDto } from "@/lib/jejak/content";
import { StoryArtwork } from "@/components/expedition/art";
import { useSpeech, useSpeechGender } from "@/lib/use-speech";
import { toSpeechLocale, toTextLocale, pickLocalizedText } from "@/lib/i18n/locales";
import { pickJejakField, type JejakCopy } from "./copy";

type Phase = "story" | "practice" | "complete";

interface AttemptFeedback {
  correct: boolean;
  correctAnswer: string;
  explanation: string;
  xpAwarded: number;
  hearts: number;
  calmMode: boolean;
}

interface SceneResult {
  xpEarned: number;
  chapterXp: number;
  hearts: number;
  nextScene: { id: string; slug: string; title: string } | null;
  chapterCompleted: boolean;
  caseCompleted: boolean;
  clue: {
    id: string;
    title: string;
    titleEn?: string;
    titleJa?: string;
    body: Record<string, string>;
  } | null;
}

export function JejakPlayer({
  scene,
  copy,
  initialHearts,
  lang,
}: {
  scene: JejakSceneDto;
  copy: JejakCopy;
  initialHearts: number;
  lang: string;
}) {
  const { speak: speakText, cancel: cancelSpeech } = useSpeech();
  const [voiceGender] = useSpeechGender(scene.languageCode);
  const speechLocale = toSpeechLocale(scene.languageCode);
  const textLocale = toTextLocale(lang);
  const isJapaneseUi = textLocale === "ja";
  const sceneTitle = pickJejakField(
    { id: scene.title, en: scene.titleEn, ja: scene.nativeTitle },
    textLocale,
  );
  const sceneSetting = pickJejakField(
    { id: scene.setting, en: scene.settingEn, ja: scene.settingJa },
    textLocale,
  );
  const sceneHook = pickJejakField(
    { id: scene.hook, en: scene.hookEn, ja: scene.hookJa },
    textLocale,
  );
  const [lineIndex, setLineIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("story");
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [choiceId, setChoiceId] = useState<string | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<AttemptFeedback | null>(null);
  const [hearts, setHearts] = useState(initialHearts);
  const [calmMode, setCalmMode] = useState(initialHearts <= 0);
  const [result, setResult] = useState<SceneResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [romanization, setRomanization] = useState(true);
  const [translation, setTranslation] = useState(true);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const startedAt = useRef(0);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const line = scene.lines[lineIndex];
  const exercise = scene.exercises[exerciseIndex] ?? null;
  const isLastLine = lineIndex >= scene.lines.length - 1;
  const isLastExercise = exerciseIndex >= scene.exercises.length - 1;
  const progressPercent =
    phase === "story"
      ? Math.round(((lineIndex + 1) / Math.max(1, scene.lines.length)) * 100)
      : phase === "practice"
        ? Math.round(((exerciseIndex + 1) / Math.max(1, scene.exercises.length)) * 100)
        : 100;

  const speak = useCallback(
    (text: string, id: string) => {
      if (speaking === id) {
        cancelSpeech();
        setSpeaking(null);
        return;
      }
      const response = speakText(text, speechLocale, {
        gender: voiceGender,
        rate: 0.9,
        onEnd: () => setSpeaking(null),
        onError: () => {
          setSpeaking(null);
          setNotice(copy.audioUnavailable);
        },
      });
      if (!response.ok) {
        setNotice(copy.audioUnavailable);
        return;
      }
      setSpeaking(id);
    },
    [cancelSpeech, copy.audioUnavailable, speakText, speechLocale, speaking, voiceGender],
  );

  const startPractice = () => {
    cancelSpeech();
    setPhase("practice");
    setExerciseIndex(0);
    setChoiceId(null);
    setOrder([]);
    setFeedback(null);
  };

  const submitAnswer = async () => {
    if (!exercise || saving) return;
    if (exercise.type === "ordering" ? order.length === 0 : !choiceId) return;
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/v1/jejak/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: scene.caseId,
          sceneId: scene.id,
          exerciseId: exercise.id,
          clientAttemptId: crypto.randomUUID(),
          answer:
            exercise.type === "ordering"
              ? { order }
              : { choiceId: choiceId ?? undefined },
          timeSpentMs: Math.max(0, Date.now() - startedAt.current),
          explanationLocale: textLocale,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.data) {
        throw new Error(copy.answerSaveError);
      }
      const data = payload.data as AttemptFeedback;
      setFeedback(data);
      setHearts((value) => data.hearts ?? value);
      setCalmMode(Boolean(data.calmMode));
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : copy.answerSaveError);
    } finally {
      setSaving(false);
    }
  };

  const nextExercise = async () => {
    if (isLastExercise) {
      await finishScene();
      return;
    }
    setExerciseIndex((value) => value + 1);
    setChoiceId(null);
    setOrder([]);
    setFeedback(null);
  };

  const finishScene = async () => {
    if (saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/v1/jejak/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: scene.caseId,
          sceneId: scene.id,
          clientEventId: crypto.randomUUID(),
          status: "completed",
          minutes: Math.max(
            1,
            Math.min(15, Math.round((Date.now() - startedAt.current) / 60000)),
          ),
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.data) {
        throw new Error(copy.progressSaveError);
      }
      setResult(payload.data as SceneResult);
      setHearts((value) => (payload.data as SceneResult).hearts ?? value);
      setPhase("complete");
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : copy.progressSaveError);
    } finally {
      setSaving(false);
    }
  };

  const activeChoices = useMemo(() => {
    if (!exercise) return [];
    if (exercise.type !== "ordering") return exercise.choices;
    return exercise.choices.filter((choice) => !order.includes(choice.id));
  }, [exercise, order]);

  const resetOrder = () => setOrder([]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-5 sm:px-6 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${lang}/jejak/${scene.caseSlug}`}
          className="exp-btn exp-btn-ghost min-h-9 px-3 py-1.5 text-[11px]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {copy.backToJejak}
        </Link>
        <div className="flex items-center gap-2">
          <span className="exp-pill bg-exp-tertiary-fixed text-exp-on-tertiary-fixed">
            {copy.beta}
          </span>
          <span className="exp-pill bg-exp-surface-low text-exp-on-surface-variant">
            <Heart className="h-3.5 w-3.5 text-exp-error" aria-hidden="true" />
            {hearts}/5
          </span>
        </div>
      </div>

      <section className="exp-card overflow-hidden">
        <div className="min-h-44 sm:min-h-56">
          <StoryArtwork
            setting={`${scene.setting} night cafe`}
            worldId="ja-jejak"
            palette={scene.palette}
            variantSeed={scene.id}
            priority
            className="h-44 w-full sm:h-56"
          >
            <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-exp-inverse-surface/85 via-exp-inverse-surface/10 to-transparent p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-exp-inverse-surface/80 px-2.5 py-1 text-[10px] font-extrabold text-exp-inverse-on-surface backdrop-blur">
                  {copy.chapter} {scene.chapterNo} ·{" "}
                  {pickJejakField(
                    {
                      id: scene.chapterTitle,
                      en: scene.chapterTitleEn,
                      ja: scene.chapterNativeTitle,
                    },
                    textLocale,
                  )}
                </span>
                <span className="rounded-full bg-exp-secondary-fixed px-2.5 py-1 text-[10px] font-extrabold text-exp-secondary">
                  {scene.sceneNo}/{scene.totalScenes} {copy.scene}
                </span>
              </div>
              <div className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  {!isJapaneseUi ? (
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-exp-secondary-fixed">
                      {scene.nativeTitle}
                    </p>
                  ) : null}
                  <h1 className="mt-0.5 truncate text-xl font-extrabold text-exp-surface-lowest drop-shadow sm:text-2xl">
                    {sceneTitle}
                  </h1>
                </div>
                <span className="hidden rounded-full bg-exp-primary/90 px-2.5 py-1 text-[10px] font-extrabold text-exp-on-primary sm:block">
                  {scene.level} · {scene.tier}
                </span>
              </div>
            </div>
          </StoryArtwork>
        </div>
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Toggle
                active={romanization}
                onClick={() => setRomanization((value) => !value)}
              >
                {copy.romanization}
              </Toggle>
              <Toggle
                active={translation}
                onClick={() => setTranslation((value) => !value)}
              >
                {copy.translation}
              </Toggle>
            </div>
            <span className="text-[10px] font-extrabold uppercase tracking-wide text-exp-on-surface-variant">
              {phase === "story"
                ? `${copy.story} ${lineIndex + 1}/${scene.lines.length}`
                : phase === "practice"
                  ? `${copy.practice} ${exerciseIndex + 1}/${scene.exercises.length}`
                  : copy.completed}
            </span>
          </div>
          <div className="exp-progress mt-2">
            <span style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      </section>

      {phase === "story" && line ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_0.65fr]">
          <section className="exp-card p-4 sm:p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-exp-primary-fixed text-sm font-extrabold text-exp-on-primary-container">
                {line.speaker?.slice(0, 1) ?? "…"}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-extrabold uppercase tracking-wide text-exp-primary">
                  {line.speaker ?? copy.story}
                </p>
                <p className="text-[10px] font-semibold text-exp-on-surface-variant">
                  {sceneSetting}
                </p>
              </div>
              <button
                type="button"
                onClick={() => speak(line.text, line.id)}
                aria-label={speaking === line.id ? copy.stop : copy.readAloud}
                className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-full bg-exp-primary text-exp-on-primary shadow-[0_3px_0_var(--exp-primary)] active:translate-y-0.5"
              >
                {speaking === line.id ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-exp-container-high bg-exp-surface-lowest p-4 sm:p-5">
              <p className="text-xl font-bold leading-relaxed text-exp-on-surface sm:text-2xl">
                {line.text}
              </p>
              {line.reading ? (
                <p className="mt-2 text-[12px] font-semibold leading-relaxed text-exp-on-surface-variant">
                  {line.reading}
                </p>
              ) : null}
              {romanization && line.romanization ? (
                <p className="mt-1 text-[12px] font-medium leading-relaxed text-exp-primary">
                  {line.romanization}
                </p>
              ) : null}
              {translation ? (
                <p className="mt-3 border-t border-exp-container-high pt-3 text-[12px] font-medium leading-relaxed text-exp-on-surface-variant">
                  {pickLocalizedText(line.translation, textLocale)}
                </p>
              ) : null}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-semibold text-exp-outline">
                {sceneHook}
              </p>
              {isLastLine ? (
                <button
                  type="button"
                  onClick={startPractice}
                  className="exp-btn exp-btn-primary"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {copy.practice}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setLineIndex((value) => value + 1)}
                  className="exp-btn exp-btn-primary"
                >
                  {copy.continueLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </section>

          <aside className="flex flex-col gap-4">
            <section className="exp-card p-4">
              <h2 className="flex items-center gap-2 text-sm font-extrabold">
                <Sparkles className="h-4 w-4 text-exp-tertiary" aria-hidden="true" />
                {copy.vocabulary}
              </h2>
              <div className="mt-2 flex flex-col gap-1.5">
                {scene.vocabulary.slice(0, 6).map((item) => (
                  <button
                    key={item.term}
                    type="button"
                    onClick={() => speak(item.term, item.term)}
                    className="flex items-center justify-between gap-2 rounded-lg bg-exp-surface-low px-2.5 py-2 text-left hover:bg-exp-container"
                  >
                    <span>
                      <span className="block text-[12px] font-extrabold">
                        {item.term}
                      </span>
                      <span className="block text-[9px] font-semibold text-exp-on-surface-variant">
                        {item.reading ?? item.romanization}
                      </span>
                    </span>
                    <span className="text-[9px] font-semibold text-exp-on-surface-variant">
                      {pickLocalizedText(item.gloss, textLocale)}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-exp-secondary-fixed bg-exp-secondary-fixed/30 p-3">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-exp-secondary">
                {copy.contentWarning}
              </p>
              <p className="mt-1 text-[10px] font-semibold leading-snug text-exp-on-surface-variant">
                {pickLocalizedText(scene.contentWarning, textLocale)}
              </p>
            </section>
          </aside>
        </div>
      ) : null}

      {phase === "practice" && exercise ? (
        <section className="exp-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-exp-outline">
                {copy.practice} {exerciseIndex + 1}/{scene.exercises.length}
              </p>
              <h2 className="mt-1 text-[16px] font-extrabold leading-snug sm:text-lg">
                {exercise.prompt}
              </h2>
            </div>
            <span className="exp-pill bg-exp-surface-low text-exp-on-surface-variant">
              {copy.skills[exercise.skill] ?? exercise.skill}
            </span>
          </div>

          {exercise.type === "ordering" ? (
            <div className="mt-4">
              <p className="text-[11px] font-semibold text-exp-on-surface-variant">
                {copy.chooseTokens}
              </p>
              <div
                className="mt-2 min-h-12 rounded-xl border-2 border-dashed border-exp-container-high bg-exp-surface-low p-2"
                aria-live="polite"
              >
                {order.length === 0 ? (
                  <p className="px-1 py-2 text-[11px] font-semibold text-exp-outline">
                    {copy.answer}…
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {order.map((id) => {
                      const choice = exercise.choices.find((item) => item.id === id);
                      return (
                        <span
                          key={id}
                          className="rounded-lg bg-exp-primary px-2.5 py-1.5 text-[12px] font-extrabold text-exp-on-primary"
                        >
                          {choice?.text ?? id}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activeChoices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => setOrder((value) => [...value, choice.id])}
                    className="exp-answer min-h-11 px-3 py-2 text-[12px] font-extrabold disabled:opacity-50"
                  >
                    {choice.text}
                  </button>
                ))}
              </div>
              {order.length > 0 && !feedback ? (
                <button
                  type="button"
                  onClick={resetOrder}
                  className="mt-2 flex items-center gap-1 text-[10px] font-extrabold text-exp-on-surface-variant hover:underline"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  {copy.reset}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {exercise.choices.map((choice, index) => {
                const selected = choiceId === choice.id;
                const state =
                  feedback && choice.id === choiceId
                    ? feedback.correct
                      ? "correct"
                      : "wrong"
                    : feedback && !feedback.correct
                      ? "muted"
                      : selected
                        ? "selected"
                        : "idle";
                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={Boolean(feedback)}
                    aria-pressed={selected}
                    onClick={() => setChoiceId(choice.id)}
                    className={`exp-answer flex min-h-12 items-center gap-2.5 px-3 py-2.5 text-left ${
                      state === "selected"
                        ? "exp-answer-selected"
                        : state === "correct"
                          ? "exp-answer-correct"
                          : state === "wrong"
                            ? "exp-answer-wrong"
                            : state === "muted"
                              ? "exp-answer-muted"
                              : ""
                    }`}
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-exp-container text-[10px] font-extrabold text-exp-on-surface-variant">
                      {String.fromCharCode(65 + index)}
                    </span>
                    <span className="text-[12px] font-extrabold">{choice.text}</span>
                    {state === "correct" ? (
                      <Check className="ml-auto h-4 w-4 text-exp-success" aria-hidden="true" />
                    ) : state === "wrong" ? (
                      <X className="ml-auto h-4 w-4 text-exp-error" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}

          {feedback ? (
            <div
              className={`mt-4 rounded-xl border p-3 ${
                feedback.correct
                  ? "border-exp-primary/30 bg-exp-primary-fixed/30"
                  : "border-exp-error/30 bg-exp-error/5"
              }`}
              role="status"
              aria-live="polite"
            >
              <p
                className={`flex items-center gap-1.5 text-[12px] font-extrabold ${
                  feedback.correct ? "text-exp-primary" : "text-exp-error"
                }`}
              >
                {feedback.correct ? (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Lightbulb className="h-4 w-4" aria-hidden="true" />
                )}
                {feedback.correct ? copy.correct : copy.incorrect}
                {feedback.xpAwarded > 0 ? ` · +${feedback.xpAwarded} XP` : ""}
              </p>
              <p className="mt-1 text-[11px] font-medium leading-relaxed text-exp-on-surface-variant">
                {feedback.explanation}
              </p>
              {!feedback.correct && feedback.correctAnswer ? (
                <p className="mt-1 text-[11px] font-bold text-exp-on-surface">
                  {copy.answer}: {feedback.correctAnswer}
                </p>
              ) : null}
              {feedback.calmMode ? (
                <p className="mt-2 text-[10px] font-bold text-exp-secondary">
                  {copy.calmMode}: {copy.heartsEmpty}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[10px] font-bold text-exp-on-surface-variant">
              <Heart className="h-3.5 w-3.5 text-exp-error" aria-hidden="true" />
              {hearts}/5
              {calmMode ? (
                <span className="rounded-full bg-exp-secondary-fixed px-2 py-0.5 text-[9px] font-extrabold text-exp-secondary">
                  {copy.calmMode}
                </span>
              ) : null}
            </div>
            {feedback ? (
              <button
                type="button"
                onClick={() => void nextExercise()}
                disabled={saving}
                className="exp-btn exp-btn-primary"
              >
                {isLastExercise ? copy.finishScene : copy.continueLabel}
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void submitAnswer()}
                disabled={
                  saving ||
                  (exercise.type === "ordering" ? order.length === 0 : !choiceId)
                }
                className="exp-btn exp-btn-primary"
              >
                {saving ? "…" : copy.answer}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
          {notice ? (
            <p className="mt-2 text-[11px] font-semibold text-exp-error" role="alert">
              {notice}
            </p>
          ) : null}
        </section>
      ) : null}

      {phase === "complete" && result ? (
        <section className="exp-card p-5 sm:p-7">
          <div className="mx-auto max-w-xl text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-exp-primary-fixed text-exp-primary">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </span>
            <p className="mt-3 text-[10px] font-extrabold uppercase tracking-[0.14em] text-exp-outline">
              {copy.clueUnlocked}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold">
              {result.clue
                ? pickJejakField(
                    {
                      id: result.clue.title,
                      en: result.clue.titleEn,
                      ja: result.clue.titleJa,
                    },
                    textLocale,
                  )
                : null}
            </h2>
            <p className="mt-2 text-sm font-medium leading-relaxed text-exp-on-surface-variant">
              {result.clue
                ? pickLocalizedText(
                    {
                      id: result.clue.body.id,
                      en: result.clue.body.en ?? result.clue.body.id,
                      ja: result.clue.body.ja,
                    },
                    textLocale,
                  )
                : null}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <Metric value={`+${result.xpEarned}`} label="XP" />
              <Metric value={`${result.hearts}/5`} label={copy.hearts} />
              <Metric
                value={result.chapterCompleted ? "✓" : "…"}
                label={copy.chapter}
              />
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {result.nextScene ? (
                <Link
                  href={`/${lang}/jejak/${scene.caseSlug}/${result.nextScene.slug}`}
                  className="exp-btn exp-btn-primary"
                >
                  {copy.nextScene}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  href={`/${lang}/jejak/${scene.caseSlug}/bukti`}
                  className="exp-btn exp-btn-amber"
                >
                  {copy.evidenceBoard}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              <Link
                href={`/${lang}/jejak/${scene.caseSlug}`}
                className="exp-btn exp-btn-ghost"
              >
                {copy.backToJejak}
              </Link>
            </div>
            {result.xpEarned === 0 ? (
              <p className="mt-3 text-[10px] font-semibold text-exp-outline">
                {copy.calmMode}: {copy.heartsEmpty}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function Toggle({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold transition-colors ${
        active
          ? "bg-exp-primary text-exp-on-primary"
          : "bg-exp-surface-low text-exp-on-surface-variant hover:bg-exp-container"
      }`}
    >
      {children}
    </button>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-xl bg-exp-surface-low px-2 py-2 text-center">
      <p className="text-lg font-extrabold text-exp-primary">{value}</p>
      <p className="text-[9px] font-extrabold uppercase tracking-wide text-exp-outline">
        {label}
      </p>
    </div>
  );
}
