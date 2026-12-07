import { MAX_TAGS_PER_LOG } from './constants.js';

/** Subset tag yang dibutuhkan untuk pencocokan otomatis. */
export interface AutoTagCandidate {
  id: string;
  name: string;
  slug: string;
  keywords: readonly string[];
}

/**
 * Slug tag: huruf kecil, tanpa diakritik, rangkaian non-huruf/angka menjadi
 * satu "-", tanpa "-" di tepi. Contoh: "Fix  Bug!" -> "fix-bug".
 */
export function normalizeTagSlug(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

/** Bentuk perbandingan teks: huruf kecil, tanpa diakritik, spasi dirapatkan. */
function foldText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Regex batas kata Unicode untuk satu istilah. Spasi/"-" di dalam istilah
 * cocok dengan rangkaian spasi atau "-" apa pun ("code review" ~ "code-review").
 * Lookaround huruf/angka memastikan "fix" tidak cocok di "prefix"/"fixing".
 */
function buildTermRegex(term: string): RegExp | null {
  const parts = foldText(term)
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  if (parts.length === 0) return null;

  const body = parts.map(escapeRegExp).join('[\\s-]+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, 'u');
}

/**
 * Mengembalikan ID tag yang cocok dengan `description` (deterministik, murni).
 *
 * Aturan:
 * 1. Hashtag `#slug` (juga `#Fix_Bug`/`#fixbug`) diprioritaskan.
 * 2. Nama tag dan `keywords` dicocokkan dengan batas kata, tanpa peka huruf
 *    besar/kecil dan diakritik.
 * 3. Urutan: hashtag dulu, lalu posisi kemunculan pertama di teks, lalu urutan
 *    `userTags`. ID unik, dibatasi `maxTags`.
 */
export function matchAutoTags(
  description: string,
  userTags: readonly AutoTagCandidate[],
  maxTags: number = MAX_TAGS_PER_LOG,
): string[] {
  if (maxTags <= 0 || userTags.length === 0 || !description) return [];

  const text = foldText(description);

  // Hashtag -> himpunan bentuk ringkas (tanpa "-"/"_") untuk dibandingkan.
  const hashtags = new Set<string>();
  for (const match of text.matchAll(/#([\p{L}\p{N}][\p{L}\p{N}_-]*)/gu)) {
    hashtags.add(match[1].replace(/[_-]+/g, ''));
  }

  const hits: { id: string; rank: number; position: number; order: number }[] =
    [];

  userTags.forEach((tag, order) => {
    const slugKey = tag.slug.replace(/-/g, '');
    if (slugKey && hashtags.has(slugKey)) {
      hits.push({ id: tag.id, rank: 0, position: 0, order });
      return;
    }

    let earliest = Infinity;
    for (const term of [tag.name, ...tag.keywords]) {
      const regex = buildTermRegex(term);
      const found = regex ? regex.exec(text) : null;
      if (found && found.index < earliest) earliest = found.index;
    }
    if (earliest !== Infinity) {
      hits.push({ id: tag.id, rank: 1, position: earliest, order });
    }
  });

  hits.sort(
    (a, b) => a.rank - b.rank || a.position - b.position || a.order - b.order,
  );

  const seen = new Set<string>();
  const result: string[] = [];
  for (const hit of hits) {
    if (seen.has(hit.id)) continue;
    seen.add(hit.id);
    result.push(hit.id);
    if (result.length >= maxTags) break;
  }
  return result;
}
