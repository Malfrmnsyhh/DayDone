import { describe, expect, it } from 'vitest';
import {
  calculateCalendarStreak,
  computeCalendarMonthSummary,
  computeCalendarPeriodProgress,
  doDateRangesOverlap,
  evaluateCalendarDay,
  isDateRequiredForLogbook,
} from './calendar.js';
import type { CalendarDayStatusType } from './types/calendar.types.js';

const BASE_PERIOD = {
  startDate: '2026-11-02', // Senin
  endDate: '2026-11-20', // Jumat
  workdays: [1, 2, 3, 4, 5],
  targetLogCount: null as number | null,
};

function makeStatus(
  date: string,
  status: CalendarDayStatusType,
  note: string | null = null,
) {
  return { date, status, note };
}

describe('calendar pure domain logic', () => {
  describe('evaluateCalendarDay & isDateRequiredForLogbook', () => {
    it('tanggal di luar periode tidak wajib logbook', () => {
      const before = evaluateCalendarDay('2026-11-01', BASE_PERIOD, []);
      const after = evaluateCalendarDay('2026-11-23', BASE_PERIOD, []);
      expect(before.inPeriod).toBe(false);
      expect(before.isRequired).toBe(false);
      expect(before.kind).toBe('OUTSIDE_PERIOD');
      expect(after.inPeriod).toBe(false);
      expect(after.isRequired).toBe(false);
    });

    it('HOLIDAY, LEAVE, SICK, dan PERMISSION membebaskan kewajiban logbook', () => {
      const statuses = [
        makeStatus('2026-11-02', 'HOLIDAY', 'Tanggal merah'),
        makeStatus('2026-11-03', 'LEAVE', 'Cuti'),
        makeStatus('2026-11-04', 'SICK', 'Sakit'),
        makeStatus('2026-11-05', 'PERMISSION', 'Izin kampus'),
      ];

      for (const item of statuses) {
        const evalResult = evaluateCalendarDay(item.date, BASE_PERIOD, statuses);
        expect(evalResult.inPeriod).toBe(true);
        expect(evalResult.isRequired).toBe(false);
        expect(evalResult.kind).toBe('EXEMPT_STATUS');
        expect(evalResult.status).toBe(item.status);
        expect(isDateRequiredForLogbook(item.date, BASE_PERIOD, statuses)).toBe(false);
      }
    });

    it('WFH dan EXTRA_WORKDAY tetap wajib logbook termasuk pada akhir pekan non-kerja rutin', () => {
      // 2026-11-07 = Sabtu, 2026-11-08 = Minggu
      const statuses = [
        makeStatus('2026-11-06', 'WFH', 'WFH Jumat'),
        makeStatus('2026-11-07', 'EXTRA_WORKDAY', 'Lembur rilis'),
        makeStatus('2026-11-08', 'WFH', 'WFH Minggu'),
      ];

      for (const item of statuses) {
        const evalResult = evaluateCalendarDay(item.date, BASE_PERIOD, statuses);
        expect(evalResult.isRequired).toBe(true);
        expect(evalResult.kind).toBe('REQUIRED_STATUS');
        expect(evalResult.status).toBe(item.status);
      }

      // Sabtu tanpa status khusus bukan hari wajib
      const plainSaturday = evaluateCalendarDay('2026-11-14', BASE_PERIOD, statuses);
      expect(plainSaturday.isRequired).toBe(false);
      expect(plainSaturday.kind).toBe('NON_WORKDAY');
    });

    it('mendukung pola hari kerja rutin kustom (mis. Selasa–Sabtu)', () => {
      const customPeriod = {
        ...BASE_PERIOD,
        workdays: [2, 3, 4, 5, 6],
      };
      // 2026-11-02 Senin -> libur rutin; 2026-11-07 Sabtu -> hari kerja rutin
      expect(isDateRequiredForLogbook('2026-11-02', customPeriod, [])).toBe(false);
      expect(isDateRequiredForLogbook('2026-11-07', customPeriod, [])).toBe(true);
    });
  });

  describe('computeCalendarMonthSummary', () => {
    it('mengeluarkan hari tidak wajib & tanggal di luar periode dari hari kosong dan penyebut progress, sementara WFH & EXTRA_WORKDAY tetap wajib', () => {
      // Periode: 2026-11-02 (Sen) s.d. 2026-11-20 (Jum). today = 2026-11-10 (Sel).
      // Hari kerja rutin 2..10: 2(Sen), 3(Sel), 4(Rab), 5(Kam), 6(Jum), 9(Sen), 10(Sel) = 7 hari.
      // Status:
      // - 2026-11-03 HOLIDAY (tidak wajib -> keluar dari penyebut)
      // - 2026-11-04 SICK (tidak wajib, user tetap isi logbook -> masuk totalLoggedDaysInMonth tapi tidak masuk penyebut/requiredDaysFilled)
      // - 2026-11-06 WFH (wajib)
      // - 2026-11-07 EXTRA_WORKDAY Sabtu (wajib -> masuk penyebut)
      // Jadi hari wajib 2..10: 2, 5, 6(WFH), 7(EXTRA), 9, 10 = 6 hari.
      // Logbook terisi: 2, 4(SICK), 5, 6(WFH), 7(EXTRA) => wajib terisi = 4 (2,5,6,7), missing = [9, 10], totalLogged = 5.
      const statuses = [
        makeStatus('2026-11-03', 'HOLIDAY'),
        makeStatus('2026-11-04', 'SICK'),
        makeStatus('2026-11-06', 'WFH'),
        makeStatus('2026-11-07', 'EXTRA_WORKDAY'),
        makeStatus('2026-11-18', 'LEAVE'), // masa depan dalam bulan yang sama
      ];
      const loggedDates = [
        '2026-11-02',
        '2026-11-04', // logbook pada hari sakit
        '2026-11-05',
        '2026-11-06',
        '2026-11-07',
      ];

      const summary = computeCalendarMonthSummary(
        '2026-11',
        '2026-11-10',
        BASE_PERIOD,
        statuses,
        loggedDates,
      );

      expect(summary).toEqual({
        month: '2026-11',
        requiredDaysElapsed: 6,
        requiredDaysFilled: 4,
        totalLoggedDaysInMonth: 5,
        missingDates: ['2026-11-09', '2026-11-10'],
        exemptDaysCount: 3, // 3(HOLIDAY), 4(SICK), 18(LEAVE)
        wfhDaysCount: 1,
        extraWorkdaysCount: 1,
        completionRate: 67, // round(4/6 * 100)
      });
    });

    it('tidak menghitung tanggal di luar periode sebagai hari kosong', () => {
      // Periode mulai 2026-11-10; today 2026-11-10 -> tanggal 2..9 Nov bukan hari kosong
      const midMonthPeriod = {
        startDate: '2026-11-10',
        endDate: '2026-11-20',
        workdays: [1, 2, 3, 4, 5],
        targetLogCount: null,
      };
      const summary = computeCalendarMonthSummary(
        '2026-11',
        '2026-11-10',
        midMonthPeriod,
        [],
        [],
      );
      expect(summary.requiredDaysElapsed).toBe(1);
      expect(summary.missingDates).toEqual(['2026-11-10']);
    });
  });

  describe('calculateCalendarStreak', () => {
    it('melewati HOLIDAY/LEAVE/SICK/PERMISSION tanpa memutus dan tanpa menambah streak (meski ada logbook di hari libur)', () => {
      const statuses = [
        makeStatus('2026-11-03', 'HOLIDAY'),
        makeStatus('2026-11-04', 'LEAVE'),
        makeStatus('2026-11-05', 'SICK'),
        makeStatus('2026-11-06', 'PERMISSION'),
      ];
      // Logbook pada 2(Sen), 3(HOLIDAY - tidak menambah streak!), dan 9(Sen)
      const loggedDates = ['2026-11-02', '2026-11-03', '2026-11-09'];

      expect(
        calculateCalendarStreak(BASE_PERIOD, statuses, loggedDates, '2026-11-09'),
      ).toBe(2);
    });

    it('tidak memutus streak bila hari ini wajib tetapi belum diisi sebelum hari berakhir', () => {
      const loggedDates = ['2026-11-02', '2026-11-03', '2026-11-04'];
      // today = 2026-11-05 (Kamis, wajib, belum diisi) -> streak masih 3
      expect(
        calculateCalendarStreak(BASE_PERIOD, [], loggedDates, '2026-11-05'),
      ).toBe(3);
    });

    it('memutus streak bila EXTRA_WORKDAY atau WFH lampau tidak diisi', () => {
      const statuses = [
        makeStatus('2026-11-07', 'EXTRA_WORKDAY'), // Sabtu wajib, tidak diisi
      ];
      const loggedDates = ['2026-11-06', '2026-11-09']; // Jumat & Senin diisi, Sabtu kosong

      expect(
        calculateCalendarStreak(BASE_PERIOD, statuses, loggedDates, '2026-11-09'),
      ).toBe(1);
    });

    it('menambah streak bila EXTRA_WORKDAY dan WFH diisi', () => {
      const statuses = [
        makeStatus('2026-11-06', 'WFH'),
        makeStatus('2026-11-07', 'EXTRA_WORKDAY'),
      ];
      const loggedDates = ['2026-11-06', '2026-11-07', '2026-11-09'];

      expect(
        calculateCalendarStreak(BASE_PERIOD, statuses, loggedDates, '2026-11-09'),
      ).toBe(3);
    });
  });

  describe('computeCalendarPeriodProgress & doDateRangesOverlap', () => {
    it('menghitung total hari wajib, berjalan, terisi, sisa hari wajib, sisa hari kalender, dan target opsional', () => {
      // BASE_PERIOD: 2026-11-02..2026-11-20 = 15 hari kerja (3 minggu Sen–Jum).
      // 1 HOLIDAY (2026-11-03) -> -1; 1 EXTRA_WORKDAY (2026-11-07) -> +1 => totalRequiredDays = 15.
      // today = 2026-11-06 (Jum):
      // hari wajib berjalan: 2, 4, 5, 6 = 4 hari; terisi: 2, 4, 5 = 3 hari.
      // sisa hari wajib: 15 - 4 = 11; sisa hari kalender: 20 - 6 = 14.
      const statuses = [
        makeStatus('2026-11-03', 'HOLIDAY'),
        makeStatus('2026-11-07', 'EXTRA_WORKDAY'),
      ];
      const progress = computeCalendarPeriodProgress(
        { ...BASE_PERIOD, targetLogCount: 10 },
        statuses,
        ['2026-11-02', '2026-11-04', '2026-11-05'],
        '2026-11-06',
      );

      expect(progress).toEqual({
        totalRequiredDays: 15,
        requiredDaysElapsed: 4,
        requiredDaysFilled: 3,
        remainingRequiredDays: 11,
        remainingCalendarDays: 14,
        targetLogCount: 10,
        completionRate: 30, // 3/10 * 100
      });
    });

    it('mendeteksi rentang tumpang tindih inklusif di tepi tanggal', () => {
      expect(
        doDateRangesOverlap('2026-09-01', '2026-10-31', '2026-10-31', '2026-12-31'),
      ).toBe(true);
      expect(
        doDateRangesOverlap('2026-09-01', '2026-10-31', '2026-11-01', '2026-12-31'),
      ).toBe(false);
    });
  });
});
