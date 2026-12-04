/**
 * Pick the best string from a free-form localized record.
 *
 * Used for content records (`{ id, en, ja, … }`) where the fallback order is
 * "requested locale → Indonesian → English → first available". UI copy uses
 * `pickLocalizedText` from `locales.ts` instead, which has a stricter locale
 * whitelist.
 */
export function pickLocalizedRecord(
  value: Record<string, string> | undefined,
  locale: string,
): string {
  if (!value) return "";
  return value[locale] ?? value.id ?? value.en ?? Object.values(value)[0] ?? "";
}
