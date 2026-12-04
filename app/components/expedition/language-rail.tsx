import Link from "next/link";
import { LANGUAGE_SUPPORT_LIST } from "@/lib/i18n/locales";

/**
 * Content-language rail. The UI locale stays in the URL prefix while the
 * story content language is an explicit query parameter, matching the
 * "UI locale never changes target language" invariant.
 */
export function LanguageRail({
  languages,
  active,
  hrefFor,
  label,
}: {
  languages?: typeof LANGUAGE_SUPPORT_LIST;
  active: string;
  hrefFor: (code: string) => string;
  label?: string;
}) {
  const list = languages ?? LANGUAGE_SUPPORT_LIST;
  return (
    <div
      className="flex snap-x items-center gap-2 overflow-x-auto pb-1.5 exp-scroll-hide"
      aria-label={label}
    >
      {label ? (
        <span className="shrink-0 pr-1 text-[10px] font-extrabold uppercase tracking-wide text-exp-outline">
          {label}
        </span>
      ) : null}
      {list.map((support) => (
        <Link
          key={support.code}
          href={hrefFor(support.code)}
          prefetch={false}
          aria-current={support.code === active ? "page" : undefined}
          className={`inline-flex min-h-11 shrink-0 snap-start items-center whitespace-nowrap rounded-full px-3.5 text-[11px] font-extrabold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-exp-primary ${
            support.code === active
              ? "bg-exp-primary text-exp-on-primary shadow-[0_2px_0_var(--exp-primary)]"
              : "bg-exp-surface-lowest text-exp-on-surface-variant hover:bg-exp-container"
          }`}
        >
          {support.label}
        </Link>
      ))}
    </div>
  );
}
