import { MAX_TAGS_PER_LOG } from '@daydone/shared';

/**
 * Seleksi tag akhir pada mode auto (murni, deterministik):
 * - pilihan manual selalu dipertahankan (urutan klik),
 * - hasil auto-tag ditambahkan kecuali tag yang sudah di-dismiss user,
 * - unik dan dibatasi `max` (default MAX_TAGS_PER_LOG).
 */
export function computeTagSelection(input: {
  manualIds: readonly string[];
  dismissedIds: ReadonlySet<string>;
  autoIds: readonly string[];
  max?: number;
}): string[] {
  const { manualIds, dismissedIds, autoIds, max = MAX_TAGS_PER_LOG } = input;
  const selection = [
    ...new Set([
      ...manualIds,
      ...autoIds.filter((id) => !dismissedIds.has(id)),
    ]),
  ];
  return selection.slice(0, max);
}

/** Dua daftar ID sama persis (urutan ikut dihitung)? */
export function sameIds(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}
