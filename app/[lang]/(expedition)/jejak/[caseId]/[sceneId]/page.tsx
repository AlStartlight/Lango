import { notFound, redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import {
  isUiLocale,
  resolveContentLanguage,
  toContentLanguage,
} from "@/lib/i18n/locales";
import { findJejakCaseBySlug } from "@/lib/jejak/content";
import { getJejakHearts, getJejakSceneForLearner } from "@/lib/jejak/progress";
import { JejakPlayer } from "@/components/jejak/player";
import { jejakCopy } from "@/components/jejak/copy";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function JejakScenePage({
  params,
}: {
  params: Promise<{ lang: string; caseId: string; sceneId: string }>;
}) {
  const { lang, caseId, sceneId } = await params;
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
  const scene = caseItem.chapters
    .flatMap((chapter) => chapter.scenes)
    .find((item) => item.slug === sceneId);
  if (!scene) notFound();
  const access = await getJejakSceneForLearner({
    userId: context.user.id,
    caseItem,
    sceneId: scene.id,
  });
  if (access.locked || !access.scene) {
    redirect(`/${lang}/jejak/${caseItem.slug}`);
  }
  const hearts = await getJejakHearts(context.user.id);

  return (
    <JejakPlayer
      scene={access.scene}
      copy={copy}
      initialHearts={hearts.hearts}
      lang={uiLocale}
    />
  );
}
