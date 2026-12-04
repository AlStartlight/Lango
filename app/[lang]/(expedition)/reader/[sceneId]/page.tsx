import { notFound, redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { isUiLocale } from "@/lib/i18n/locales";
import { getSceneDetail } from "@/lib/story/repository";
import { getEpisodeJourney, episodeIdFromSceneId } from "@/lib/story/journey";
import { StoryReader } from "@/components/story/story-reader";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
};

export default async function ReaderPage({
  params,
}: {
  params: Promise<{ lang: string; sceneId: string }>;
}) {
  const { lang, sceneId } = await params;
  const context = await getSessionContext();
  if (!context) redirect(`/${lang}/sign-in`);
  const uiLocale = isUiLocale(lang) ? lang : "en";
  const explanationLocale = ["id", "en", "ja"].includes(context.user.explanationLocale)
    ? context.user.explanationLocale
    : "en";
  // Both loaders only need the scene id. Resolve the episode from the content
  // map (O(1)) and run them together so the reader pays one round trip window
  // instead of two sequential ones.
  const language = sceneId.slice(0, 2);
  const episodeId = episodeIdFromSceneId(sceneId);
  const [scene, journey] = await Promise.all([
    getSceneDetail(context.user.id, sceneId, explanationLocale),
    episodeId
      ? getEpisodeJourney(context.user.id, { language, episodeId })
      : Promise.resolve(null),
  ]);
  if (!scene) notFound();
  if (!journey) notFound();
  if (journey.current?.status === "locked") {
    redirect(`/${lang}/reader?locked=${scene.episode.id}`);
  }

  return (
    <>
      <StoryReader scene={scene} locale={uiLocale} journey={journey} />
    </>
  );
}
