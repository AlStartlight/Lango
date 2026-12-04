"use client";

import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import {
  LANGUAGE_REGISTRY,
  UI_LOCALES,
  type UiLocale,
  toContentLanguage,
} from "@/lib/i18n/locales";
import { switchLocaleInPath } from "@/lib/i18n/paths";
import { applyDocumentLocale } from "@/lib/i18n/dom";

interface LocaleSwitcherProps {
  currentLocale: string;
  /** Pass true from authenticated shells to persist to User.uiLocale. */
  isAuthenticated?: boolean;
  /** Show the current learning language hint inside the menu. */
  contentLanguage?: string | null;
  className?: string;
  onLocaleChanged?: (next: UiLocale) => void;
  /**
   * `inline` renders the list inside the flow (used by the mobile menu so the
   * drawer's height animation never clips the list). `popover` floats the
   * list under the trigger for the desktop header.
   */
  variant?: "popover" | "inline";
}

interface LocaleApiResponse {
  success?: boolean;
  data?: { user?: { uiLocale?: string } };
  error?: { code?: string; message?: string };
}

function isUiLocaleValue(value: string): value is UiLocale {
  return (UI_LOCALES as readonly string[]).includes(value);
}

export function LocaleSwitcher({
  currentLocale,
  isAuthenticated,
  contentLanguage,
  className = "",
  onLocaleChanged,
  variant = "popover",
}: LocaleSwitcherProps) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState<UiLocale | null>(null);
  const [error, setError] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const inline = variant === "inline";

  const activeLocale = isUiLocaleValue(currentLocale) ? currentLocale : "en";
  const active = LANGUAGE_REGISTRY[toContentLanguage(activeLocale)];
  const learning = contentLanguage
    ? LANGUAGE_REGISTRY[
        isUiLocaleValue(contentLanguage)
          ? toContentLanguage(contentLanguage)
          : (contentLanguage as keyof typeof LANGUAGE_REGISTRY)
      ]
    : null;

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  async function changeLocale(next: UiLocale) {
    if (next === activeLocale || saving) return;
    setError("");
    setSaving(next);

    const query = searchParams.toString();
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const currentPath = `${pathname}${query ? `?${query}` : ""}${hash}`;
    const nextPath = switchLocaleInPath(currentPath, next);

    try {
      let persisted = false;
      if (isAuthenticated !== false) {
        const response = await fetch("/api/v1/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uiLocale: next }),
        });
        if (response.ok) {
          persisted = true;
        } else if (response.status === 401 && isAuthenticated === undefined) {
          // Anonymous marketing visitor: fall through to the cookie endpoint.
          persisted = false;
        } else {
          const body = (await response.json().catch(() => null)) as LocaleApiResponse | null;
          setError(body?.error?.message ?? t("settings.saveError"));
          return;
        }
      }

      if (!persisted) {
        const response = await fetch("/api/v1/locale", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uiLocale: next }),
        });
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as LocaleApiResponse | null;
          setError(body?.error?.message ?? t("settings.saveError"));
          return;
        }
      }

      await i18n.changeLanguage(next);
      applyDocumentLocale(next);
      setOpen(false);
      onLocaleChanged?.(next);
      router.replace(nextPath, { scroll: false });
    } catch {
      setError(t("settings.saveError"));
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className={`relative ${inline ? "w-full" : ""} ${className}`} ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={`flex min-h-11 items-center gap-2 rounded-xl border border-border-default bg-surface px-3 text-sm text-primary transition-colors hover:bg-elevated ${
          inline ? "w-full justify-between" : ""
        }`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t("settings.uiLocale")}
        aria-busy={Boolean(saving)}
      >
        <Image
          src={active.flag}
          alt=""
          width={20}
          height={14}
          className="h-3.5 w-5 rounded-sm object-cover"
        />
        <span className={inline ? "inline" : "hidden sm:inline"}>{active.label}</span>
        <span className={inline ? "hidden" : "sm:hidden"}>{active.code.toUpperCase()}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t("settings.uiLocale")}
          className={`overflow-hidden rounded-2xl border border-border-default bg-surface p-1.5 shadow-xl ${
            inline
              ? "mt-2 w-full"
              : "absolute right-0 top-[calc(100%+0.5rem)] z-[70] w-72 max-w-[calc(100vw-1rem)]"
          }`}
        >
          <p className="px-3 py-2 text-xs font-medium uppercase tracking-wider text-muted">
            {t("settings.uiLocale")}
          </p>
          <div className="max-h-[min(21rem,55vh)] overflow-y-auto overscroll-contain">
            {UI_LOCALES.map((locale) => {
              const entry = LANGUAGE_REGISTRY[toContentLanguage(locale)];
              const selected = locale === activeLocale;
              return (
                <button
                  key={locale}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => changeLocale(locale)}
                  disabled={Boolean(saving)}
                  className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    selected
                      ? "bg-accent-primary-dim text-accent-primary"
                      : "text-secondary-text hover:bg-elevated"
                  }`}
                >
                  <Image
                    src={entry.flag}
                    alt=""
                    width={20}
                    height={14}
                    className="h-3.5 w-5 rounded-sm object-cover"
                  />
                  <span lang={entry.htmlLang} className="flex-1">
                    {entry.label}
                  </span>
                  {saving === locale ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : selected ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {learning && learning.code !== toContentLanguage(activeLocale) && (
            <p className="border-t border-border-default px-3 py-2 text-xs text-muted">
              {t("learning.shell.targetMismatch", {
                interface: active.label,
                learning: learning.label,
              })}
            </p>
          )}

          {error && (
            <p role="alert" className="px-3 py-2 text-xs text-state-error">
              {error}
            </p>
          )}
          <p className="border-t border-border-default px-3 py-2 text-xs text-muted">
            {t("settings.preferenceNote")}
          </p>
        </div>
      )}
    </div>
  );
}
