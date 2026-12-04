/**
 * Minimal `{placeholder}` interpolation used by the UI copy modules.
 *
 * Missing values keep the original token so a translation bug is visible in
 * the UI instead of rendering "undefined".
 */
export function fillTemplate(
  template: string,
  values?: Record<string, string | number | unknown>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    values && key in values ? String(values[key]) : match,
  );
}
