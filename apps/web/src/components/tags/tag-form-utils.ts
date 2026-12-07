/** Memecah input koma menjadi daftar kata kunci mentah (tanpa elemen kosong). */
export function splitKeywordInput(raw: string): string[] {
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Pratinjau kata kunci: transform yang sama dengan server (huruf kecil, tanpa duplikat). */
export function normalizeKeywordPreview(keywords: readonly string[]): string[] {
  return [
    ...new Set(keywords.map((k) => k.toLowerCase().replace(/\s+/g, ' '))),
  ];
}

/** Isu Zod pertama per field, untuk pesan error inline. */
export function firstIssueByField(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of issues) {
    const field = String(issue.path[0] ?? 'form');
    if (!(field in result)) result[field] = issue.message;
  }
  return result;
}

export const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
