import { MAX_SCHEDULE_QUERY_RANGE_MS } from '@daydone/shared';
import { describe, expect, it } from 'vitest';
import {
  buildAllDayIsoBounds,
  buildScheduleSearchParams,
  extractAllDayInclusiveDates,
  formatEventTimeRange,
  formatViewRangeLabel,
  getAgendaRangeDates,
  getMondayWeekDates,
  getSixWeekMonthGrid,
  getViewQueryRange,
  isoToZonedParts,
  parseScheduleUrlParams,
  shiftYmd,
  shiftYmdByMonths,
  stepAnchorDate,
  zonedWallTimeToIso,
} from './schedule-date.js';

const VALID_UUID = '11111111-1111-4111-8111-111111111111';

describe('schedule-date pure utilities', () => {
  describe('getMondayWeekDates & getSixWeekMonthGrid', () => {
    it('menghitung minggu Senin–Minggu secara deterministik termasuk ketika anchor jatuh pada hari Minggu', () => {
      // 2027-01-10 adalah hari Minggu; Senin-nya 2027-01-04
      const week = getMondayWeekDates('2027-01-10');
      expect(week).toEqual([
        '2027-01-04',
        '2027-01-05',
        '2027-01-06',
        '2027-01-07',
        '2027-01-08',
        '2027-01-09',
        '2027-01-10',
      ]);

      // Lintas tahun: 2027-01-01 adalah Jumat -> mulai Senin 2026-12-28
      const crossYear = getMondayWeekDates('2027-01-01');
      expect(crossYear[0]).toBe('2026-12-28');
      expect(crossYear[6]).toBe('2027-01-03');
    });

    it('menghitung grid bulan tepat 6 minggu (42 sel) dimulai Senin beserta tanggal bulan sebelum/sesudah', () => {
      const grid = getSixWeekMonthGrid('2027-01-15');
      expect(grid.month).toBe('2027-01');
      expect(grid.dates).toHaveLength(42);
      // 1 Jan 2027 = Jumat -> 4 hari dari Des 2026 (Sen 28, Sel 29, Rab 30, Kam 31)
      expect(grid.dates[0]).toBe('2026-12-28');
      expect(grid.dates[4]).toBe('2027-01-01');
      expect(grid.dates[41]).toBe('2027-02-07');
    });

    it('menggeser bulan dengan clamp tanggal akhir bulan (31 Jan -> 28 Feb)', () => {
      expect(shiftYmdByMonths('2027-01-31', 1)).toBe('2027-02-28');
      expect(shiftYmdByMonths('2027-01-15', -1)).toBe('2026-12-15');
      expect(shiftYmd('2027-02-28', 1)).toBe('2027-03-01');
    });
  });

  describe('getViewQueryRange (<= 62 hari untuk semua view)', () => {
    it('rentang Minggu (7 hari), Bulan (42 hari penuh 6 minggu), dan Agenda (14 hari) tidak pernah melebihi 62 hari', () => {
      for (const view of ['week', 'month', 'agenda'] as const) {
        const range = getViewQueryRange(view, '2027-01-15', 'Asia/Jakarta');
        const diffMs = Date.parse(range.to) - Date.parse(range.from);

        expect(diffMs).toBeGreaterThan(0);
        expect(diffMs).toBeLessThanOrEqual(MAX_SCHEDULE_QUERY_RANGE_MS);
      }

      const monthRange = getViewQueryRange('month', '2027-01-15', 'Asia/Jakarta');
      expect(monthRange.startDate).toBe('2026-12-28');
      expect(monthRange.endDate).toBe('2027-02-07');
      expect(monthRange.daysCount).toBe(42);
      expect(monthRange.from).toBe('2026-12-28T00:00:00+07:00');
      expect(monthRange.to).toBe('2027-02-08T00:00:00+07:00');

      const agendaDates = getAgendaRangeDates('2027-01-05');
      expect(agendaDates).toHaveLength(14);
      expect(stepAnchorDate('week', '2027-01-05', 1)).toBe('2027-01-12');
      expect(stepAnchorDate('agenda', '2027-01-05', -1)).toBe('2026-12-29');
      expect(stepAnchorDate('month', '2027-01-31', 1)).toBe('2027-02-28');
    });
  });

  describe('zonedWallTimeToIso & isoToZonedParts', () => {
    it('mengonversi tanggal/jam dinding ke ISO ber-offset Asia/Jakarta & WITA secara deterministik', () => {
      const wib = zonedWallTimeToIso('2027-01-05', '09:30', 'Asia/Jakarta');
      expect(wib).toBe('2027-01-05T09:30:00+07:00');
      expect(Date.parse(wib)).toBe(Date.UTC(2027, 0, 5, 2, 30, 0));

      const wita = zonedWallTimeToIso('2027-01-05', '09:30', 'Asia/Makassar');
      expect(wita).toBe('2027-01-05T09:30:00+08:00');
      expect(Date.parse(wita)).toBe(Date.UTC(2027, 0, 5, 1, 30, 0));
    });

    it('memformat ISO UTC dari API ke timezone jadwal tanpa pergeseran hari/jam', () => {
      // 17:30 UTC -> 00:30 hari berikutnya di Asia/Jakarta (+07:00)
      const parts = isoToZonedParts('2027-01-05T17:30:00.000Z', 'Asia/Jakarta');
      expect(parts).toEqual({
        date: '2027-01-06',
        time: '00:30',
        hours: 0,
        minutes: 30,
        totalMinutes: 30,
      });
    });

    it('membangun dan mengekstrak batas all-day eksplisit satu hari maupun multi-hari', () => {
      const single = buildAllDayIsoBounds('2027-01-05', '2027-01-05', 'Asia/Jakarta');
      expect(single).toEqual({
        startAt: '2027-01-05T00:00:00+07:00',
        endAt: '2027-01-06T00:00:00+07:00',
      });
      expect(
        extractAllDayInclusiveDates(single.startAt, single.endAt, 'Asia/Jakarta'),
      ).toEqual({ startDate: '2027-01-05', endDate: '2027-01-05' });

      const multi = buildAllDayIsoBounds('2027-01-05', '2027-01-07', 'Asia/Jakarta');
      expect(
        extractAllDayInclusiveDates(multi.startAt, multi.endAt, 'Asia/Jakarta'),
      ).toEqual({ startDate: '2027-01-05', endDate: '2027-01-07' });

      expect(
        formatEventTimeRange({
          ...single,
          timezone: 'Asia/Jakarta',
          allDay: true,
        }),
      ).toBe('Sepanjang hari');
    });

    it('memformat label rentang aktif dalam bahasa Indonesia', () => {
      expect(formatViewRangeLabel('week', '2027-01-06')).toBe('4–10 Januari 2027');
      expect(formatViewRangeLabel('month', '2027-01-06')).toBe('Januari 2027');
    });
  });

  describe('parseScheduleUrlParams & buildScheduleSearchParams', () => {
    it('menormalisasi parameter view, date, tagId, dan status yang tidak valid ke nilai aman', () => {
      const bad = new URLSearchParams(
        'view=year&date=2027-02-31&tagId=bukan-uuid&status=UNKNOWN',
      );
      const parsed = parseScheduleUrlParams(bad, '2027-01-05', 'week');

      expect(parsed).toEqual({
        view: 'week',
        date: '2027-01-05',
        tagId: undefined,
        status: undefined,
        wasNormalized: true,
      });
    });

    it('mempertahankan parameter valid dan membangun URLSearchParams yang bersih', () => {
      const good = new URLSearchParams(
        `view=month&date=2027-01-15&tagId=${VALID_UUID}&status=DONE`,
      );
      const parsed = parseScheduleUrlParams(good, '2027-01-05', 'week');

      expect(parsed).toEqual({
        view: 'month',
        date: '2027-01-15',
        tagId: VALID_UUID,
        status: 'DONE',
        wasNormalized: false,
      });

      const rebuilt = buildScheduleSearchParams(parsed);
      expect(rebuilt.toString()).toBe(
        `view=month&date=2027-01-15&tagId=${VALID_UUID}&status=DONE`,
      );
    });
  });
});
