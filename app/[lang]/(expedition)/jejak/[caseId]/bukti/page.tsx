import { notFound, redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import {
  isUiLocale,
  resolveContentLanguage,
  toContentLanguage,
} from "@/lib/i18n/locales";
import { findJejakCaseBySlug } from "@/lib/jejak/content";
import { getJejakCaseProgress } from "@/lib/jejak/progress";
import { JejakDeduction } from "@/components/jejak/deduction";
import { jejakCopy } from "@/components/jejak/copy";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function JejakDeductionPage({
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
  // Tetap buka berkas sesuai locale URL meskipun bahasa belajar profil berbeda.
  const caseItem =
    findJejakCaseBySlug(language, caseId) ??
    findJejakCaseBySlug(toContentLanguage(uiLocale), caseId);
  if (!caseItem) notFound();
  const progress = await getJejakCaseProgress(
    context.user.id,
    caseItem,
  );
  if (progress.completedScenes < progress.totalScenes) {
    redirect(`/${lang}/jejak/${caseItem.slug}`);
  }
  if (progress.completed) {
    redirect(`/${lang}/jejak/${caseItem.slug}`);
  }

  return <JejakDeduction caseFile={progress} copy={copy} lang={uiLocale} />;
}
