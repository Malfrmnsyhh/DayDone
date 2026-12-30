import { describe, expect, it } from 'vitest';
import {
  buildPaginationItems,
  formatResultRange,
  formatSnippetForCard,
  MAX_LOG_SEARCH_LENGTH,
  normalizeDateRangeParams,
  parseLimitParam,
  parsePageParam,
  parseSearchParam,
  parseTagIdParam,
} from './log-list-params.js';

describe('log-list-params helpers', () => {
  describe('parseSearchParam & parseTagIdParam', () => {
    it('memangkas dan membatasi search maksimal 100 karakter', () => {
      expect(parseSearchParam(null)).toBeUndefined();
      expect(parseSearchParam('   ')).toBeUndefined();
      expect(parseSearchParam('  react router  ')).toBe('react router');

      const longQuery = 'a'.repeat(145);
      const normalized = parseSearchParam(longQuery);
      expect(normalized).toHaveLength(MAX_LOG_SEARCH_LENGTH);
      expect(normalized).toBe('a'.repeat(100));
    });

    it('hanya menerima tagId berupa UUID valid dan membuang nilai lain', () => {
      const validUuid = '550e8400-e29b-41d4-a716-446655440000';
      expect(parseTagIdParam(validUuid)).toBe(validUuid);
      expect(parseTagIdParam(`  ${validUuid}  `)).toBe(validUuid);

      expect(parseTagIdParam(null)).toBeUndefined();
      expect(parseTagIdParam('')).toBeUndefined();
      expect(parseTagIdParam('not-a-uuid')).toBeUndefined();
      expect(parseTagIdParam('tag-fix')).toBeUndefined();
      expect(parseTagIdParam('12345')).toBeUndefined();
    });
  });

  describe('parsePageParam & parseLimitParam', () => {
    it('menormalisasi page tidak valid ke 1', () => {
      expect(parsePageParam(null)).toBe(1);
      expect(parsePageParam('')).toBe(1);
      expect(parsePageParam('abc')).toBe(1);
      expect(parsePageParam('0')).toBe(1);
      expect(parsePageParam('-3')).toBe(1);
      expect(parsePageParam('4')).toBe(4);
    });

    it('hanya menerima limit 10, 25, atau 50 dan fallback ke 10', () => {
      expect(parseLimitParam('10')).toBe(10);
      expect(parseLimitParam('25')).toBe(25);
      expect(parseLimitParam('50')).toBe(50);
      expect(parseLimitParam('15')).toBe(10);
      expect(parseLimitParam('abc')).toBe(10);
      expect(parseLimitParam(null)).toBe(10);
    });
  });

  describe('normalizeDateRangeParams', () => {
    it('membuang tanggal tidak valid dan menyelaraskan from > to', () => {
      expect(normalizeDateRangeParams('invalid', '2026-11-31')).toEqual({
        from: undefined,
        to: undefined,
      });
      expect(normalizeDateRangeParams('2026-11-20', '2026-11-10')).toEqual({
        from: '2026-11-20',
        to: '2026-11-20',
      });
      expect(normalizeDateRangeParams('2026-11-01', '2026-11-30')).toEqual({
        from: '2026-11-01',
        to: '2026-11-30',
      });
    });
  });

  describe('buildPaginationItems', () => {
    it('menampilkan seluruh nomor bila halaman <= 7', () => {
      expect(buildPaginationItems(1, 1)).toEqual([1]);
      expect(buildPaginationItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
      expect(buildPaginationItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    });

    it('menyisipkan ellipsis untuk halaman banyak tanpa celah tunggal', () => {
      expect(buildPaginationItems(1, 10)).toEqual([1, 2, 'ellipsis', 10]);
      expect(buildPaginationItems(3, 10)).toEqual([1, 2, 3, 4, 'ellipsis', 10]);
      expect(buildPaginationItems(5, 10)).toEqual([
        1,
        'ellipsis',
        4,
        5,
        6,
        'ellipsis',
        10,
      ]);
      expect(buildPaginationItems(8, 10)).toEqual([1, 'ellipsis', 7, 8, 9, 10]);
      expect(buildPaginationItems(10, 10)).toEqual([1, 'ellipsis', 9, 10]);
    });
  });

  describe('formatResultRange', () => {
    it('memformat rentang hasil yang akurat dalam bahasa Indonesia', () => {
      expect(formatResultRange(1, 10, 82, 10)).toBe(
        'Menampilkan 1–10 dari 82 catatan',
      );
      expect(formatResultRange(9, 10, 82, 2)).toBe(
        'Menampilkan 81–82 dari 82 catatan',
      );
      expect(formatResultRange(1, 10, 0, 0)).toBe('Menampilkan 0 catatan');
    });
  });

  describe('formatSnippetForCard', () => {
    it('mempertahankan cuplikan pendek dan merapikan pemotongan tengah kata dari API', () => {
      expect(formatSnippetForCard('Rapat harian tim frontend')).toBe(
        'Rapat harian tim frontend',
      );

      const midWordApiSnippet =
        'Mengerjakan restruktur dashboard web DayDone agar pemisahan Beranda, Logbook, dan Rekap menjadi lebih ringkas dan mudah dipindai oleh mahasiswa magang setiap harinya sebel…';
      const formatted = formatSnippetForCard(midWordApiSnippet, 200);
      expect(formatted).not.toContain('sebel…');
      expect(formatted.endsWith('harinya…')).toBe(true);
    });
  });
});
