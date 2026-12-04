"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Loader2 } from "lucide-react";
import {
  LANGUAGE_SUPPORT_LIST,
  UI_LOCALES,
  defaultLevelForLanguage,
  isLanguageCode,
  isLevelForLanguage,
  levelsForLanguage,
  toContentLanguage,
  toRouteLocale,
  type CurriculumLevelCode,
  type LanguageCode,
  type UiLocale,
} from "@/lib/i18n/locales";
import { switchLocaleInPath } from "@/lib/i18n/paths";
import { applyDocumentLocale } from "@/lib/i18n/dom";
import type { LanguageAvailability } from "@/lib/learning/curriculum";

interface LanguageSettingsProps {
  locale: string;
  user: {
    uiLocale: string;
    targetLanguage: string;
    curriculumLevel: string | null;
    explanationLocale: string;
    timezone: string;
  };
  availability: Partial<Record<LanguageCode, LanguageAvailability>>;
  hasUnsavedPassword?: boolean;
}

type SaveState = "idle" | "saving" | "saved" | "error";

function selectClasses() {
  return "mt-1 min-h-11 w-full rounded-xl border border-default bg-base px-3 text-sm text-primary outline-none focus:border-accent-primary focus:ring-2 focus:ring-accent-primary/15 disabled:opacity-60";
}

export function LanguageSettings({
  locale,
  user,
  availability,
  hasUnsavedPassword = false,
}: LanguageSettingsProps) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialTarget = isLanguageCode(user.targetLanguage)
    ? user.targetLanguage
    : "en";
  const initialLevel = isLevelForLanguage(initialTarget, user.curriculumLevel ?? "")
    ? (user.curriculumLevel as CurriculumLevelCode)
    : defaultLevelForLanguage(initialTarget);

  const [uiLocale, setUiLocale] = useState<UiLocale>(
    (UI_LOCALES as readonly string[]).includes(locale)
      ? (locale as UiLocale)
      : "en",
  );
  const [targetLanguage, setTargetLanguage] = useState<LanguageCode>(initialTarget);
  const [curriculumLevel, setCurriculumLevel] =
    useState<CurriculumLevelCode>(initialLevel);
  const [explanationLocale, setExplanationLocale] = useState(
    ["en", "id", "ja"].includes(user.explanationLocale)
      ? user.explanationLocale
      : "en",
  );
  const [syncLanguages, setSyncLanguages] = useState(false);
  const [draftTarget, setDraftTarget] = useState<LanguageCode | null>(null);
  const [draftLevel, setDraftLevel] = useState<CurriculumLevelCode | null>(null);
  const [changeNote, setChangeNote] = useState("");
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState("");
  const [pendingLocale, setPendingLocale] = useState<UiLocale | null>(null);
  const [pendingApply, setPendingApply] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const shownTarget = draftTarget ?? targetLanguage;
  const shownLevel = draftLevel ?? curriculumLevel;
  const hasPendingLanguageChange =
    shownTarget !== targetLanguage || shownLevel !== curriculumLevel;

  const levels = levelsForLanguage(shownTarget);
  const targetSupport = LANGUAGE_SUPPORT_LIST.find(
    (language) => language.code === shownTarget,
  );
  const targetCounts = availability[shownTarget];

  const availabilityLabel = useMemo(() => {
    const counts = availability[shownTarget];
    if (!counts || counts.status === "none") {
      return t("settings.availabilityNone");
    }
    if (counts.status === "full") return t("settings.availabilityFull");
    if (counts.status === "beta") {
      return t("settings.availabilityBeta", { count: counts.totalQuestions });
    }
    return t("settings.availabilityPreview", {
      count: counts.totalQuestions,
    });
  }, [availability, shownTarget, t]);

  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
    },
    [],
  );

  function flashSaved() {
    setState("saved");
    if (savedTimer.current) clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setState("idle"), 2500);
  }

  async function save(
    payload: Record<string, unknown>,
    navigation?: { nextLocale: UiLocale },
  ) {
    setState("saving");
    setError("");
    try {
      const response = await fetch("/api/v1/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setError(body?.error?.message ?? t("settings.saveError"));
        setState("error");
        return false;
      }

      flashSaved();

      if (navigation) {
        const query = searchParams.toString();
        const hash = typeof window !== "undefined" ? window.location.hash : "";
        const currentPath = `${pathname}${query ? `?${query}` : ""}${hash}`;
        await i18n.changeLanguage(navigation.nextLocale);
        applyDocumentLocale(navigation.nextLocale);
        router.replace(switchLocaleInPath(currentPath, navigation.nextLocale), {
          scroll: false,
        });
      }
      return true;
    } catch {
      setError(t("settings.saveError"));
      setState("error");
      return false;
    }
  }

  async function applyUiLocale(next: UiLocale) {
    if (next === uiLocale) return;
    const previous = {
      uiLocale,
      targetLanguage,
      curriculumLevel,
    };
    setUiLocale(next);
    const payload: Record<string, unknown> = { uiLocale: next };

    if (syncLanguages) {
      const nextTarget = toContentLanguage(next);
      const nextLevel = isLevelForLanguage(nextTarget, curriculumLevel)
        ? curriculumLevel
        : defaultLevelForLanguage(nextTarget);
      payload.targetLanguage = nextTarget;
      payload.curriculumLevel = nextLevel;
      setTargetLanguage(nextTarget);
      setCurriculumLevel(nextLevel);
    }

    const ok = await save(payload, { nextLocale: next });
    if (!ok) {
      setUiLocale(previous.uiLocale);
      setTargetLanguage(previous.targetLanguage);
      setCurriculumLevel(previous.curriculumLevel);
      return;
    }

    if (syncLanguages) {
      // The UI-locale change just persisted its own target language; a stale
      // draft would otherwise contradict the saved preference.
      setDraftTarget(null);
      setDraftLevel(null);
      setChangeNote("");
    }
  }

  function requestUiLocale(next: UiLocale) {
    if (next === uiLocale) return;
    if (hasUnsavedPassword) {
      setPendingLocale(next);
      return;
    }
    void applyUiLocale(next);
  }

  function chooseTargetLanguage(next: LanguageCode) {
    if (next === shownTarget) return;
    const nextLevel = isLevelForLanguage(next, shownLevel)
      ? shownLevel
      : defaultLevelForLanguage(next);
    setDraftTarget(next);
    setDraftLevel(nextLevel);
    setChangeNote("");
  }

  function chooseLevel(next: CurriculumLevelCode) {
    if (next === shownLevel) return;
    setDraftLevel(next);
    setChangeNote("");
  }

  async function applyLanguageChange() {
    if (!hasPendingLanguageChange || state === "saving") return;

    const nextTarget = shownTarget;
    const nextLevel = shownLevel;
    const nextUi = syncLanguages ? toRouteLocale(nextTarget) : uiLocale;
    const shouldNavigate = nextUi !== uiLocale;
    const previousUi = uiLocale;

    const payload: Record<string, unknown> = {
      targetLanguage: nextTarget,
      curriculumLevel: nextLevel,
      ...(syncLanguages ? { uiLocale: nextUi } : {}),
    };

    if (shouldNavigate) setUiLocale(nextUi);

    const ok = shouldNavigate
      ? await save(payload, { nextLocale: nextUi })
      : await save(payload);

    if (!ok) {
      // Keep the draft so the learner can retry without re-selecting.
      if (shouldNavigate) setUiLocale(previousUi);
      return;
    }

    setTargetLanguage(nextTarget);
    setCurriculumLevel(nextLevel);
    setDraftTarget(null);
    setDraftLevel(null);
    setChangeNote(
      t("settings.targetLanguageChanged", {
        language:
          LANGUAGE_SUPPORT_LIST.find((language) => language.code === nextTarget)
            ?.label ?? nextTarget,
      }),
    );

    if (!shouldNavigate) router.refresh();
  }

  function requestApplyLanguageChange() {
    if (!hasPendingLanguageChange) return;
    const nextUi = syncLanguages ? toRouteLocale(shownTarget) : uiLocale;
    if (hasUnsavedPassword && nextUi !== uiLocale) {
      setPendingApply(true);
      return;
    }
    void applyLanguageChange();
  }

  async function applyExplanationLocale(next: string) {
    if (next === explanationLocale) return;
    const previous = explanationLocale;
    setExplanationLocale(next);
    const ok = await save({ explanationLocale: next });
    if (!ok) setExplanationLocale(previous);
  }

  const currentUiLabel = LANGUAGE_SUPPORT_LIST.find(
    (language) => language.routeLocale === uiLocale,
  )?.label;

  return (
    <section
      id="bahasa"
      aria-labelledby="language-settings-title"
      className="rounded-2xl border border-default bg-surface p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="language-settings-title"
            className="text-sm font-semibold uppercase tracking-wider text-muted-text"
          >
            {t("settings.languageSection")}
          </h2>
          <p className="mt-1 text-sm text-secondary-text">
            {t("settings.preferenceNote")}
          </p>
        </div>
        <div aria-live="polite" className="min-h-6 text-xs">
          {state === "saving" && (
            <span className="inline-flex items-center gap-1.5 text-muted-text">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              {t("settings.saving")}
            </span>
          )}
          {state === "saved" && (
            <span className="inline-flex items-center gap-1.5 text-state-success">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {t("settings.saved")}
            </span>
          )}
          {state === "error" && (
            <span role="alert" className="text-state-error">
              {error}
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ui-locale" className="text-sm font-medium text-primary">
            {t("settings.uiLocale")}
          </label>
          <select
            id="ui-locale"
            value={uiLocale}
            onChange={(event) => requestUiLocale(event.target.value as UiLocale)}
            disabled={state === "saving"}
            aria-describedby="ui-locale-help"
            aria-busy={state === "saving"}
            className={selectClasses()}
          >
            {UI_LOCALES.map((entry) => {
              const language = LANGUAGE_SUPPORT_LIST.find(
                (item) => item.routeLocale === entry,
              );
              return (
                <option key={entry} value={entry} lang={language?.htmlLang}>
                  {language?.label ?? entry}
                </option>
              );
            })}
          </select>
          <p id="ui-locale-help" className="mt-1.5 text-xs text-muted-text">
            {t("settings.uiLocaleHelp")}
          </p>
          {user.uiLocale !== uiLocale && (
            <p className="mt-1 text-xs text-muted-text">
              {t("settings.accountPreference", {
                language:
                  LANGUAGE_SUPPORT_LIST.find(
                    (language) => language.routeLocale === user.uiLocale,
                  )?.label ?? user.uiLocale,
              })}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="target-language"
            className="text-sm font-medium text-primary"
          >
            {t("settings.targetLanguage")}
          </label>
          <select
            id="target-language"
            value={shownTarget}
            onChange={(event) =>
              chooseTargetLanguage(event.target.value as LanguageCode)
            }
            disabled={state === "saving"}
            aria-describedby="target-language-help"
            className={selectClasses()}
          >
            {LANGUAGE_SUPPORT_LIST.map((language) => (
              <option key={language.code} value={language.code}>
                {language.label}
              </option>
            ))}
          </select>
          <p id="target-language-help" className="mt-1.5 text-xs text-muted-text">
            {t("settings.targetLanguageHelp")}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-default px-2 py-0.5 text-secondary-text">
              {targetSupport?.framework}
            </span>
            <span className="rounded-full border border-default px-2 py-0.5 text-secondary-text">
              {availabilityLabel}
            </span>
            {targetCounts && targetCounts.totalQuestions > 0 && (
              <>
                <span className="text-muted-text">
                  {t("settings.questionsCount", {
                    count: targetCounts.totalQuestions,
                  })}
                </span>
                <span className="text-muted-text">
                  {t("settings.lessonsCount", {
                    count: targetCounts.totalLessons,
                  })}
                </span>
              </>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="curriculum-level"
            className="text-sm font-medium text-primary"
          >
            {t("settings.curriculumLevel")}
          </label>
          <select
            id="curriculum-level"
            value={shownLevel}
            onChange={(event) =>
              chooseLevel(event.target.value as CurriculumLevelCode)
            }
            disabled={state === "saving"}
            className={selectClasses()}
          >
            {levels.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-muted-text">
            {t("settings.targetProgressNote")}
          </p>
        </div>

        <div>
          <label
            htmlFor="explanation-locale"
            className="text-sm font-medium text-primary"
          >
            {t("settings.explanationLocale")}
          </label>
          <select
            id="explanation-locale"
            value={explanationLocale}
            onChange={(event) => void applyExplanationLocale(event.target.value)}
            disabled={state === "saving"}
            className={selectClasses()}
          >
            <option value="en">English</option>
            <option value="id">Bahasa Indonesia</option>
            <option value="ja">日本語</option>
          </select>
        </div>
      </div>

      <label className="mt-5 flex min-h-11 items-center gap-3 rounded-xl border border-default bg-base px-3 py-2 text-sm text-secondary-text">
        <input
          type="checkbox"
          checked={syncLanguages}
          onChange={(event) => setSyncLanguages(event.target.checked)}
          className="h-4 w-4 rounded border-default accent-accent-primary"
        />
        {t("settings.syncLanguages")}
      </label>

      <div className="mt-4 flex flex-col gap-3 rounded-xl border border-default bg-base px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p aria-live="polite" className="text-xs text-secondary-text">
          {hasPendingLanguageChange
            ? t("settings.unsavedLanguageChange")
            : changeNote}
        </p>
        <button
          type="button"
          onClick={requestApplyLanguageChange}
          disabled={!hasPendingLanguageChange || state === "saving"}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-accent-primary px-5 text-sm font-semibold text-white hover:bg-accent-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {state === "saving" && hasPendingLanguageChange
            ? t("settings.saving")
            : t("settings.applyChanges")}
        </button>
      </div>

      <p className="mt-4 text-xs text-muted-text">
        {t("settings.timezone")}: {user.timezone}
      </p>

      {(pendingLocale || pendingApply) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="language-confirm-title"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setPendingLocale(null);
              setPendingApply(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-default bg-surface p-6 shadow-xl">
            <h3
              id="language-confirm-title"
              className="text-base font-semibold text-primary"
            >
              {pendingApply
                ? t("settings.applyChanges")
                : t("settings.switchLanguage")}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-secondary-text">
              {t("settings.dirtyPasswordPrompt")}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingLocale(null);
                  setPendingApply(false);
                }}
                className="min-h-11 rounded-xl border border-default px-4 text-sm font-medium text-secondary-text hover:bg-elevated"
              >
                {t("settings.cancel")}
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextLocale = pendingLocale;
                  const applyPending = pendingApply;
                  setPendingLocale(null);
                  setPendingApply(false);
                  if (applyPending) void applyLanguageChange();
                  else if (nextLocale) void applyUiLocale(nextLocale);
                }}
                className="min-h-11 rounded-xl bg-accent-primary px-4 text-sm font-semibold text-white hover:bg-accent-primary/90"
              >
                {pendingApply
                  ? t("settings.applyChanges")
                  : t("settings.switchLanguage")}
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {state === "saved" && currentUiLabel
          ? t("settings.languageChanged", { language: currentUiLabel })
          : ""}
      </p>
    </section>
  );
}
