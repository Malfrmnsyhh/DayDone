import { describe, expect, it } from 'vitest';
import {
  computeRecapConsistencyDonut,
  computeRecapStatusComposition,
  computeRecapWeeklyConsistency,
  summarizeRecapTagDistribution,
  type RecapCalendarContext,
} from './recap-visuals.js';
import type { CalendarDayStatusType } from './types/calendar.types.js';
import type { LogTagDistributionItem } from './types/log.types.js';

function makeCalendarContext(
  overrides: Partial<{
    startDate: string;
    endDate: string;
    workdays: number[];
    statuses: Array<{ date: string; status: CalendarDayStatusType; note?: string | null }>;
  }> = {},
): RecapCalendarContext {
  const periodId = '22222222-2222-4222-8222-222222222222';
  return {
    hasActivePeriod: true,
    activePeriod: {
      id: periodId,
      name: 'Magang Semester 7',
      institution: 'PT Teknologi Nusantara',
      startDate: overrides.startDate ?? '2026-11-02',
      endDate: overrides.endDate ?? '2026-11-20',
      workdays: overrides.workdays ?? [1, 2, 3, 4, 5],
      targetLogCount: null,
      isActive: true,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    },
    dayStatuses: (overrides.statuses ?? []).map((item, idx) => ({
      id: `status-${idx}`,
      periodId,
      date: item.date,
      status: item.status,
      note: item.note ?? null,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    })),
  };
}

describe('recap-visuals pure calculations', () => {
  describe('computeRecapConsistencyDonut', () => {
    it('menghormati semantik Kalender Magang (exempt keluar penyebut, WFH/EXTRA wajib, logbook hari libur tidak ubah persentase)', () => {
      // Periode 2..20 Nov 2026, today = 10 Nov (Selasa).
      // Hari kerja rutin 2..10: 2, 3, 4, 5, 6, 9, 10 (7 hari).
      // 3 Nov HOLIDAY (exempt, tapi user isi logbook!), 4 Nov SICK (exempt),
      // 6 Nov WFH (wajib), 7 Nov Sabtu EXTRA_WORKDAY (wajib).
      // Wajib berjalan: 2, 5, 6(WFH), 7(EXTRA), 9, 10 => 6 hari.
      // Terisi wajib: 2, 5, 6, 7 => 4 hari; missing: 9, 10 => 2 hari; optionalLoggedDays: 1 (3 Nov).
      const ctx = makeCalendarContext({
        statuses: [
          { date: '2026-11-03', status: 'HOLIDAY' },
          { date: '2026-11-04', status: 'SICK' },
          { date: '2026-11-06', status: 'WFH' },
          { date: '2026-11-07', status: 'EXTRA_WORKDAY' },
        ],
      });

      const donut = computeRecapConsistencyDonut(
        '2026-11',
        '2026-11-10',
        ['2026-11-02', '2026-11-03', '2026-11-05', '2026-11-06', '2026-11-07'],
        ctx,
      );

      expect(donut).toEqual({
        month: '2026-11',
        mode: 'CALENDAR',
        hasElapsedRequiredDays: true,
        requiredDaysElapsed: 6,
        filledDays: 4,
        missingDays: 2,
        percentage: 67,
        optionalLoggedDays: 1,
      });
    });

    it('mengembalikan hasElapsedRequiredDays=false dan percentage=null bila belum ada hari wajib berjalan (bukan 0% gagal)', () => {
      const ctx = makeCalendarContext({
        startDate: '2026-11-16',
        endDate: '2026-11-30',
      });
      // today = 10 Nov (sebelum periode mulai)
      const donut = computeRecapConsistencyDonut('2026-11', '2026-11-10', [], ctx);

      expect(donut.hasElapsedRequiredDays).toBe(false);
      expect(donut.percentage).toBeNull();
      expect(donut.requiredDaysElapsed).toBe(0);
    });

    it('memakai fallback Senin–Jumat bila tidak ada periode aktif', () => {
      // 1..6 Nov 2026: 1 Min, 2 Sen, 3 Sel, 4 Rab, 5 Kam, 6 Jum => 5 hari kerja
      const donut = computeRecapConsistencyDonut(
        '2026-11',
        '2026-11-06',
        ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04'],
        null,
      );

      expect(donut).toEqual({
        month: '2026-11',
        mode: 'FALLBACK_MON_FRI',
        hasElapsedRequiredDays: true,
        requiredDaysElapsed: 5,
        filledDays: 3,
        missingDays: 2,
        percentage: 60,
        optionalLoggedDays: 1, // Minggu 1 Nov tidak menambah konsistensi hari kerja
      });
    });
  });

  describe('computeRecapWeeklyConsistency', () => {
    it('memecah minggu Senin–Minggu dalam bulan, menandai minggu mendatang dan minggu tanpa hari wajib secara jujur', () => {
      // Nov 2026:
      // Minggu 1: 1 Nov (Minggu saja) -> NO_REQUIRED_DAYS
      // Minggu 2: 2–8 Nov (Sen–Min) -> 3 Nov HOLIDAY -> 4 hari wajib (2,4,5,6); isi 3 -> 75%
      // Minggu 3: 9–15 Nov (today = 10 Nov) -> wajib berjalan 9, 10 (2 hari); isi 2 -> 100%
      // Minggu 4: 16–22 Nov -> UPCOMING
      // Minggu 5: 23–29 Nov -> UPCOMING
      // Minggu 6: 30 Nov (Senin) -> UPCOMING
      const ctx = makeCalendarContext({
        statuses: [{ date: '2026-11-03', status: 'HOLIDAY' }],
      });

      const buckets = computeRecapWeeklyConsistency(
        '2026-11',
        '2026-11-10',
        ['2026-11-02', '2026-11-04', '2026-11-05', '2026-11-09', '2026-11-10'],
        ctx,
      );

      expect(buckets).toHaveLength(6);
      expect(buckets[0]).toMatchObject({
        label: 'Minggu 1',
        startDate: '2026-11-01',
        endDate: '2026-11-01',
        state: 'NO_REQUIRED_DAYS',
        percentage: null,
      });
      expect(buckets[1]).toMatchObject({
        label: 'Minggu 2',
        startDate: '2026-11-02',
        endDate: '2026-11-08',
        requiredDaysElapsed: 4,
        filledDays: 3,
        missingDays: 1,
        percentage: 75,
        state: 'ACTIVE',
      });
      expect(buckets[2]).toMatchObject({
        label: 'Minggu 3',
        startDate: '2026-11-09',
        endDate: '2026-11-15',
        requiredDaysElapsed: 2,
        filledDays: 2,
        missingDays: 0,
        percentage: 100,
        state: 'ACTIVE',
      });
      expect(buckets[3]).toMatchObject({
        label: 'Minggu 4',
        startDate: '2026-11-16',
        endDate: '2026-11-22',
        state: 'UPCOMING',
        percentage: null,
      });
      expect(buckets[5]).toMatchObject({
        label: 'Minggu 6',
        startDate: '2026-11-30',
        endDate: '2026-11-30',
        state: 'UPCOMING',
        percentage: null,
      });
    });
  });

  describe('summarizeRecapTagDistribution', () => {
    it('mengurutkan deterministik (logCount desc, name asc), membatasi 6 teratas, dan menggabungkan sisa ke Lainnya', () => {
      const items: LogTagDistributionItem[] = [
        { tagId: 't1', name: 'Review', slug: 'review', color: 'sky', logCount: 4 },
        { tagId: 't2', name: 'Feature', slug: 'feature', color: 'periwinkle', logCount: 8 },
        { tagId: 't3', name: 'Bugfix', slug: 'bugfix', color: 'amber', logCount: 4 },
        { tagId: 't4', name: 'Docs', slug: 'docs', color: 'emerald', logCount: 3 },
        { tagId: 't5', name: 'Meeting', slug: 'meeting', color: 'lilac', logCount: 3 },
        { tagId: 't6', name: 'Deploy', slug: 'deploy', color: 'sky', logCount: 2 },
        { tagId: 't7', name: 'Testing', slug: 'testing', color: 'amber', logCount: 1 },
        { tagId: 't8', name: 'Design', slug: 'design', color: 'lilac', logCount: 1 },
      ];

      const summary = summarizeRecapTagDistribution(items, 12, 3, 6);

      expect(summary.hasTaggedLogs).toBe(true);
      expect(summary.entries.map((e) => e.name)).toEqual([
        'Feature',
        'Bugfix',
        'Review',
        'Docs',
        'Meeting',
        'Deploy',
      ]);
      expect(summary.otherEntry).toEqual({
        label: 'Lainnya',
        tagCount: 2,
        logCount: 2,
      });
      expect(summary.maxCount).toBe(8);
      expect(summary.taggedLogCount).toBe(12);
      expect(summary.untaggedLogCount).toBe(3);
    });
  });

  describe('computeRecapStatusComposition', () => {
    it('mengembalikan null bila tidak ada periode aktif', () => {
      expect(computeRecapStatusComposition('2026-11', null)).toBeNull();
    });

    it('menghitung 5 kategori saling eksklusif pada irisan bulan dan periode aktif dengan total segmen = total hari irisan', () => {
      // Irisan Nov 2026 dengan periode 2..20 Nov = 19 hari kalender
      // 2..20 Nov terdiri dari: 15 hari kerja rutin (Sen–Jum) + 4 hari akhir pekan (7,8,14,15)
      // Status khusus:
      // - 3 Nov HOLIDAY (exempt) -> -1 routine workday
      // - 4 Nov LEAVE (exempt) -> -1 routine workday
      // - 6 Nov WFH -> -1 routine workday, +1 WFH
      // - 7 Nov Sabtu EXTRA_WORKDAY -> -1 routine non-workday, +1 EXTRA_WORKDAY
      // - 19 Nov (rencana masa depan) PERMISSION -> -1 routine workday, +1 exempt
      // Hasil: routineWorkday = 11, WFH = 1, EXTRA_WORKDAY = 1, EXEMPT = 3, routineNonWorkday = 3 -> sum = 19!
      const ctx = makeCalendarContext({
        statuses: [
          { date: '2026-11-03', status: 'HOLIDAY' },
          { date: '2026-11-04', status: 'LEAVE' },
          { date: '2026-11-06', status: 'WFH' },
          { date: '2026-11-07', status: 'EXTRA_WORKDAY' },
          { date: '2026-11-19', status: 'PERMISSION' },
        ],
      });

      const comp = computeRecapStatusComposition('2026-11', ctx);
      expect(comp).not.toBeNull();
      expect(comp!.totalDaysInIntersection).toBe(19);
      expect(comp!.intersectionStart).toBe('2026-11-02');
      expect(comp!.intersectionEnd).toBe('2026-11-20');

      const byKey = Object.fromEntries(comp!.segments.map((s) => [s.key, s.count]));
      expect(byKey).toEqual({
        ROUTINE_WORKDAY: 11,
        WFH: 1,
        EXTRA_WORKDAY: 1,
        EXEMPT: 3,
        ROUTINE_NON_WORKDAY: 3,
      });

      const sum = comp!.segments.reduce((acc, seg) => acc + seg.count, 0);
      expect(sum).toBe(comp!.totalDaysInIntersection);
    });

    it('mengembalikan totalDaysInIntersection=0 bila bulan di luar periode aktif', () => {
      const ctx = makeCalendarContext({
        startDate: '2026-11-02',
        endDate: '2026-11-20',
      });
      const comp = computeRecapStatusComposition('2026-10', ctx);
      expect(comp?.totalDaysInIntersection).toBe(0);
    });
  });
});
