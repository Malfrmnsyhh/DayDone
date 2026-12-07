import {
  MAX_TAGS_PER_LOG,
  MAX_TAGS_PER_USER,
  matchAutoTags,
  normalizeTagSlug,
  type AutoTagCandidate,
} from '@daydone/shared';
import { STARTER_TAGS, buildDummyEntries, type DummyEntry } from './dummy-logs.js';

export interface ExistingTag extends AutoTagCandidate {
  id: string;
}

export interface SeedPlan {
  entries: DummyEntry[];
  skippedExisting: number;
  skippedFuture: number;
  /** Tag starter yang belum dimiliki user dan masih muat dalam batas 30 tag. */
  startersToCreate: (typeof STARTER_TAGS)[number][];
  /** Tag user + starter baru (id `new:<slug>` untuk yang belum dibuat). */
  candidates: ExistingTag[];
}

/** Rencana seeder murni: tidak menyentuh DB, dipakai dry-run maupun eksekusi nyata. */
export function planSeed(input: {
  months: readonly string[];
  existingDates: ReadonlySet<string>;
  userTags: readonly ExistingTag[];
  today: string;
}): SeedPlan {
  const { entries, skippedExisting, skippedFuture } = buildDummyEntries(
    input.months,
    input.existingDates,
    input.today,
  );

  const existingSlugs = new Set(input.userTags.map((tag) => tag.slug));
  const room = Math.max(0, MAX_TAGS_PER_USER - input.userTags.length);
  const startersToCreate = STARTER_TAGS.filter(
    (tag) => !existingSlugs.has(normalizeTagSlug(tag.name)),
  ).slice(0, room);

  const candidates: ExistingTag[] = [
    ...input.userTags,
    ...startersToCreate.map((tag) => ({
      id: `new:${normalizeTagSlug(tag.name)}`,
      name: tag.name,
      slug: normalizeTagSlug(tag.name),
      keywords: tag.keywords,
    })),
  ];

  return { entries, skippedExisting, skippedFuture, startersToCreate, candidates };
}

/** ID tag (sudah di-resolve ke ID asli) untuk satu entri, maks. MAX_TAGS_PER_LOG. */
export function tagIdsForEntry(
  entry: DummyEntry,
  candidates: readonly ExistingTag[],
): string[] {
  return matchAutoTags(entry.description, candidates, MAX_TAGS_PER_LOG);
}
