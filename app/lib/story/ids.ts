/**
 * Story IDs are hierarchical and immutable:
 * `{language}-{world}-u{unit}-p{sceneNo}` belongs to episode
 * `{language}-{world}-u{unit}-l{episodeNo}` (ten scenes per episode).
 *
 * Kept as a pure helper so pages, reports, and loaders derive the same id.
 */
export function episodeIdForSceneId(sceneId: string): string {
  const arcId = sceneId.replace(/-p\d+$/, "");
  const sceneNumber = Number(sceneId.match(/-p(\d+)$/)?.[1] ?? "1");
  return `${arcId}-l${String(Math.ceil(sceneNumber / 10)).padStart(2, "0")}`;
}
