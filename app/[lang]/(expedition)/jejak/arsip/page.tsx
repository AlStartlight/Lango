import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, ScrollText, Star, Trophy } from "lucide-react";
import { getSessionContext } from "@/lib/auth/session";
import { isUiLocale, pickLocalizedText, toTextLocale } from "@/lib/i18n/locales";
import { getJejakArchive } from "@/lib/jejak/progress";
import { jejakCopy } from "@/components/jejak/copy";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function JejakArchivePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const context = await getSessionContext();
  if (!context) redirect(`/${lang}/sign-in`);
  const uiLocale = isUiLocale(lang) ? lang : "en";
  const copy = jejakCopy(uiLocale);
  const textLocale = toTextLocale(uiLocale);
  const isJapaneseUi = textLocale === "ja";
  const archive = await getJejakArchive(context.user.id);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6 lg:py-9">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="exp-pill bg-exp-secondary-fixed text-exp-secondary">
            <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
            {copy.archive}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {copy.archive}
          </h1>
          <p className="mt-1 text-sm font-medium text-exp-on-surface-variant">
            {copy.noArchiveBody}
          </p>
        </div>
        <Link href={`/${lang}/jejak`} className="exp-btn exp-btn-ghost">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {copy.backToJejak}
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <Metric icon={<ScrollText className="h-4 w-4 text-exp-primary" />} value={archive.completedCases} label={copy.caseFile} />
        <Metric icon={<Star className="h-4 w-4 text-exp-secondary" />} value={archive.stars} label={copy.stars} />
        <Metric icon={<Trophy className="h-4 w-4 text-exp-tertiary" />} value={archive.clues} label={copy.clues} />
      </div>

      {archive.cases.length === 0 ? (
        <section className="exp-card p-6 sm:p-8">
          <div className="mx-auto max-w-xl text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-exp-surface-low text-exp-outline">
              <ScrollText className="h-8 w-8" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-xl font-extrabold">{copy.noArchive}</h2>
            <p className="mt-2 text-sm font-medium text-exp-on-surface-variant">
              {copy.noArchiveBody}
            </p>
            <Link href={`/${lang}/jejak`} className="exp-btn exp-btn-primary mt-4">
              {copy.openCase}
            </Link>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {archive.cases.map((item) => (
            <Link
              key={item.id}
              href={`/${lang}/jejak/${item.slug}`}
              className="exp-card group flex items-center gap-3 p-4 transition-transform hover:-translate-y-0.5"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-exp-primary-fixed text-lg font-extrabold text-exp-primary">
                {pickLocalizedText(item.titleTranslation, textLocale).slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-extrabold uppercase tracking-wide text-exp-outline">
                  {item.languageCode.toUpperCase()} · {item.stars}/3 {copy.stars}
                </span>
                <span className="mt-0.5 block truncate text-sm font-extrabold">
                  {pickLocalizedText(item.titleTranslation, textLocale)}
                </span>
                {!isJapaneseUi ? (
                  <span className="block truncate text-[10px] font-semibold text-exp-on-surface-variant">
                    {item.nativeTitle}
                  </span>
                ) : null}
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-exp-primary transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      )}

      <p className="text-[10px] font-medium leading-snug text-exp-outline">
        {copy.reviewNote}
      </p>
    </div>
  );
}

function Metric({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
}) {
  return (
    <div className="exp-card flex items-center gap-2 px-3 py-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-exp-surface-low">
        {icon}
      </span>
      <span>
        <span className="block text-sm font-extrabold">{value}</span>
        <span className="block text-[9px] font-extrabold uppercase tracking-wide text-exp-outline">
          {label}
        </span>
      </span>
    </div>
  );
}
