import {
  MAX_TAGS_PER_LOG,
  TAG_COLORS,
  matchAutoTags,
  normalizeTagSlug,
} from '@daydone/shared';
import { describe, expect, it } from 'vitest';
import {
  STARTER_TAGS,
  buildDummyEntries,
  generateDescription,
  getWeekdaysInMonth,
} from './dummy-logs.js';

describe('buildDummyEntries (non-destruktif)', () => {
  const today = '2026-12-07';

  it('mengisi seluruh hari kerja kosong pada bulan target', () => {
    const { entries, skippedExisting, skippedFuture } = buildDummyEntries(
      ['2026-11'],
      new Set(),
      today,
    );
    expect(entries).toHaveLength(21);
    expect(skippedExisting).toBe(0);
    expect(skippedFuture).toBe(0);
  });

  it('melewati tanggal yang sudah ada dan tidak pernah memuatnya di hasil', () => {
    const existing = new Set(['2026-11-02', '2026-11-03']);
    const { entries, skippedExisting } = buildDummyEntries(
      ['2026-11'],
      existing,
      today,
    );
    expect(skippedExisting).toBe(2);
    expect(entries).toHaveLength(19);
    expect(entries.some((e) => existing.has(e.date))).toBe(false);
  });

  it('idempoten: semua tanggal sudah ada → tidak ada entri baru', () => {
    const all = new Set(getWeekdaysInMonth('2026-11'));
    expect(buildDummyEntries(['2026-11'], all, today).entries).toEqual([]);
  });

  it('tanggal setelah hari ini dilewati (tanpa logbook masa depan)', () => {
    const { entries, skippedFuture } = buildDummyEntries(
      ['2026-12'],
      new Set(),
      '2026-12-03',
    );
    expect(entries.map((e) => e.date)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ]);
    expect(skippedFuture).toBe(getWeekdaysInMonth('2026-12').length - 3);
  });
});

describe('STARTER_TAGS & auto-tagging', () => {
  const candidates = STARTER_TAGS.map((tag, i) => ({
    id: `tag-${i}`,
    name: tag.name,
    slug: normalizeTagSlug(tag.name),
    keywords: tag.keywords,
  }));

  it('5 tag starter: warna valid, slug unik, kata kunci wajar', () => {
    expect(STARTER_TAGS.map((t) => t.name)).toEqual([
      'Fix Bug',
      'Feature',
      'Meeting',
      'Review',
      'Docs',
    ]);
    for (const tag of STARTER_TAGS) {
      expect(TAG_COLORS).toContain(tag.color);
      expect(tag.keywords.length).toBeGreaterThan(3);
      expect(tag.keywords.length).toBeLessThanOrEqual(15);
    }
    expect(new Set(candidates.map((c) => c.slug)).size).toBe(5);
  });

  it('setiap deskripsi dummy mendapat 1–5 tag dan kelima tag terpakai', () => {
    const dates = ['2026-09', '2026-10', '2026-11'].flatMap(getWeekdaysInMonth);
    const coverage = new Set<string>();

    for (const date of dates) {
      const ids = matchAutoTags(
        generateDescription(date),
        candidates,
        MAX_TAGS_PER_LOG,
      );
      expect(ids.length).toBeGreaterThanOrEqual(1);
      expect(ids.length).toBeLessThanOrEqual(MAX_TAGS_PER_LOG);
      ids.forEach((id) => coverage.add(id));
    }
    expect(coverage.size).toBe(5);
  });
});
