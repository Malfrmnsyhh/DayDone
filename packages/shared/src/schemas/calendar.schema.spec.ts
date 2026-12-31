import { describe, expect, it } from 'vitest';
import {
  calendarOverviewQuerySchema,
  createInternshipPeriodSchema,
  listCalendarDayStatusesQuerySchema,
  updateInternshipPeriodSchema,
  upsertCalendarDayStatusSchema,
} from './calendar.schema.js';

describe('calendar.schema', () => {
  describe('createInternshipPeriodSchema', () => {
    it('menerima periode valid, mengurutkan workdays, dan menormalkan string kosong ke null', () => {
      const parsed = createInternshipPeriodSchema.parse({
        name: '  Magang Semester 7 ',
        institution: '   ',
        startDate: '2026-09-01',
        endDate: '2026-12-31',
        workdays: [5, 1, 3, 2, 4],
        targetLogCount: 80,
      });

      expect(parsed).toEqual({
        name: 'Magang Semester 7',
        institution: null,
        startDate: '2026-09-01',
        endDate: '2026-12-31',
        workdays: [1, 2, 3, 4, 5],
        targetLogCount: 80,
      });
    });

    it('menolak endDate sebelum startDate', () => {
      const res = createInternshipPeriodSchema.safeParse({
        name: 'Magang',
        startDate: '2026-11-10',
        endDate: '2026-11-01',
        workdays: [1, 2, 3, 4, 5],
      });
      expect(res.success).toBe(false);
    });

    it('menolak workdays kosong, duplikat, atau di luar 0–6', () => {
      expect(
        createInternshipPeriodSchema.safeParse({
          name: 'Magang',
          startDate: '2026-11-01',
          endDate: '2026-11-30',
          workdays: [],
        }).success,
      ).toBe(false);

      expect(
        createInternshipPeriodSchema.safeParse({
          name: 'Magang',
          startDate: '2026-11-01',
          endDate: '2026-11-30',
          workdays: [1, 1, 2],
        }).success,
      ).toBe(false);

      expect(
        createInternshipPeriodSchema.safeParse({
          name: 'Magang',
          startDate: '2026-11-01',
          endDate: '2026-11-30',
          workdays: [1, 7],
        }).success,
      ).toBe(false);
    });

    it('menolak targetLogCount 0, negatif, atau pecahan', () => {
      for (const bad of [0, -5, 12.5]) {
        expect(
          createInternshipPeriodSchema.safeParse({
            name: 'Magang',
            startDate: '2026-11-01',
            endDate: '2026-11-30',
            workdays: [1, 2, 3, 4, 5],
            targetLogCount: bad,
          }).success,
        ).toBe(false);
      }
    });
  });

  describe('updateInternshipPeriodSchema', () => {
    it('menolak body kosong dan rentang tanggal terbalik', () => {
      expect(updateInternshipPeriodSchema.safeParse({}).success).toBe(false);
      expect(
        updateInternshipPeriodSchema.safeParse({
          startDate: '2026-12-01',
          endDate: '2026-11-01',
        }).success,
      ).toBe(false);
    });
  });

  describe('upsertCalendarDayStatusSchema', () => {
    it('menerima semua 6 status valid dan menolak catatan > 200 karakter', () => {
      for (const status of [
        'HOLIDAY',
        'LEAVE',
        'SICK',
        'PERMISSION',
        'WFH',
        'EXTRA_WORKDAY',
      ]) {
        expect(
          upsertCalendarDayStatusSchema.safeParse({ status, note: 'Catatan singkat' })
            .success,
        ).toBe(true);
      }

      expect(
        upsertCalendarDayStatusSchema.safeParse({
          status: 'HOLIDAY',
          note: 'a'.repeat(201),
        }).success,
      ).toBe(false);

      expect(
        upsertCalendarDayStatusSchema.safeParse({ status: 'UNKNOWN' }).success,
      ).toBe(false);
    });
  });

  describe('listCalendarDayStatusesQuerySchema & calendarOverviewQuerySchema', () => {
    it('membatasi rentang day-statuses maksimal 366 hari inklusif', () => {
      // 2024 tahun kabisat = 366 hari inklusif -> lolos
      expect(
        listCalendarDayStatusesQuerySchema.safeParse({
          from: '2024-01-01',
          to: '2024-12-31',
        }).success,
      ).toBe(true);

      // 367 hari -> ditolak
      expect(
        listCalendarDayStatusesQuerySchema.safeParse({
          from: '2024-01-01',
          to: '2025-01-01',
        }).success,
      ).toBe(false);

      // from > to -> ditolak
      expect(
        listCalendarDayStatusesQuerySchema.safeParse({
          from: '2026-11-20',
          to: '2026-11-01',
        }).success,
      ).toBe(false);
    });

    it('memvalidasi format month dan today pada overview query', () => {
      expect(
        calendarOverviewQuerySchema.safeParse({
          month: '2026-11',
          today: '2026-11-18',
        }).success,
      ).toBe(true);

      expect(
        calendarOverviewQuerySchema.safeParse({ month: '2026-13' }).success,
      ).toBe(false);

      expect(
        calendarOverviewQuerySchema.safeParse({
          month: '2026-11',
          today: '2026-02-31',
        }).success,
      ).toBe(false);
    });
  });
});
