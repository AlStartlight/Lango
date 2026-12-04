import { JA_KOMOREBI_SANJI } from "./ja";
import type { JejakCase } from "./types";

export const JEJAK_CASES: JejakCase[] = [JA_KOMOREBI_SANJI];

export function getJejakCaseByLanguage(language: string): JejakCase | null {
  return JEJAK_CASES.find((item) => item.languageCode === language) ?? null;
}

export function getJejakCaseById(caseId: string): JejakCase | null {
  return JEJAK_CASES.find((item) => item.id === caseId) ?? null;
}

export function getJejakCaseBySlug(
  language: string,
  slug: string,
): JejakCase | null {
  return (
    JEJAK_CASES.find(
      (item) => item.languageCode === language && item.slug === slug,
    ) ?? null
  );
}

export function getJejakScene(
  caseId: string,
  sceneId: string,
): { case: JejakCase; scene: JejakCase["chapters"][number]["scenes"][number] } | null {
  const found = getJejakCaseById(caseId);
  if (!found) return null;
  for (const chapter of found.chapters) {
    const scene = chapter.scenes.find((item) => item.id === sceneId);
    if (scene) return { case: found, scene };
  }
  return null;
}

export type { JejakCase } from "./types";
