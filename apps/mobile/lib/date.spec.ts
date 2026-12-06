import { describe, expect, it } from 'vitest';
import {
  calculateLogStreak,
  formatDateIndonesian,
  formatMonthYearIndonesian,
  formatShortDateIndonesian,
  getCurrentLocalMonthString,
  getCurrentWeekDates,
  getMissingWeekdays,
  getTodayLocalDateString,
  isValidDateString,
  parseLocalDate,
  WEEKDAY_SHORT_LABELS,
  shiftLocalDateString,
} from './date';

describe('mobile date helpers', () => {
  it('getTodayLocalDateString mengembalikan YYYY-MM-DD sesuai kalender lokal tanpa pergeseran UTC', () => {
    const earlyMorningLocal = new Date(2026, 10, 26, 0, 30, 0); // 26 Nov 2026 00:30 lokal
    const lateNightLocal = new Date(2026, 0, 1, 23, 59, 59); // 1 Jan 2026 23:59 lokal

    expect(getTodayLocalDateString(earlyMorningLocal)).toBe('2026-11-26');
    expect(getTodayLocalDateString(lateNightLocal)).toBe('2026-01-01');
  });

  it('parseLocalDate menjaga tanggal batas (1 Jan, 31 Des, 29 Feb kabisat) pada jam 00:00 lokal', () => {
    const jan1 = parseLocalDate('2026-01-01');
    expect(jan1.getFullYear()).toBe(2026);
    expect(jan1.getMonth()).toBe(0);
    expect(jan1.getDate()).toBe(1);
    expect(jan1.getHours()).toBe(0);

    const dec31 = parseLocalDate('2026-12-31');
    expect(dec31.getFullYear()).toBe(2026);
    expect(dec31.getMonth()).toBe(11);
    expect(dec31.getDate()).toBe(31);

    const leapDay = parseLocalDate('2024-02-29');
    expect(leapDay.getFullYear()).toBe(2024);
    expect(leapDay.getMonth()).toBe(1);
    expect(leapDay.getDate()).toBe(29);
  });

  it('formatDateIndonesian menampilkan format lengkap bahasa Indonesia', () => {
    expect(formatDateIndonesian('2026-11-26')).toBe('Kamis, 26 November 2026');
  });

  it('formatShortDateIndonesian menampilkan format ringkas bahasa Indonesia', () => {
    expect(formatShortDateIndonesian('2026-11-26')).toBe('26 Nov 2026');
  });

  it('getCurrentLocalMonthString mengembalikan YYYY-MM lokal dengan zero-padding', () => {
    expect(getCurrentLocalMonthString(new Date(2026, 0, 15))).toBe('2026-01');
    expect(getCurrentLocalMonthString(new Date(2026, 10, 28))).toBe('2026-11');
  });

  it('formatMonthYearIndonesian memformat YYYY-MM menjadi nama bulan dan tahun Indonesia', () => {
    expect(formatMonthYearIndonesian('2026-11')).toBe('November 2026');
    expect(formatMonthYearIndonesian('2026-01')).toBe('Januari 2026');
  });

  it('isValidDateString menerima tanggal kalender valid dan menolak tanggal mustahil', () => {
    expect(isValidDateString('2026-11-28')).toBe(true);
    expect(isValidDateString('2024-02-29')).toBe(true); // tahun kabisat
    expect(isValidDateString('2026-02-29')).toBe(false); // bukan kabisat
    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('28-11-2026')).toBe(false);
  });

  it('shiftLocalDateString menggeser hari lintas batas bulan dan tahun dengan akurat', () => {
    expect(shiftLocalDateString('2026-11-28', -1)).toBe('2026-11-27');
    expect(shiftLocalDateString('2026-01-01', -1)).toBe('2025-12-31');
    expect(shiftLocalDateString('2024-02-28', 1)).toBe('2024-02-29');
    expect(shiftLocalDateString('2026-02-28', 1)).toBe('2026-03-01');
  });

  it('getMissingWeekdays hanya menghitung hari Senin-Jumat yang belum terisi sampai today', () => {
    // Nov 2026: 1=Min, 2=Sen, 3=Sel, 4=Rab, 5=Kam, 6=Jum, 7=Sab
    const missing = getMissingWeekdays(
      '2026-11',
      ['2026-11-02', '2026-11-04'],
      '2026-11-06',
    );
    expect(missing).toEqual(['2026-11-03', '2026-11-05', '2026-11-06']);
  });
});

describe('getCurrentWeekDates', () => {
  it('selalu mulai Senin dan berisi 7 tanggal', () => {
    // 2026-12-03 adalah hari Kamis
    const week = getCurrentWeekDates('2026-12-03');

    expect(week).toHaveLength(7);
    expect(week[0]).toBe('2026-11-30'); // Senin
    expect(week[6]).toBe('2026-12-06'); // Minggu
  });

  it('memperlakukan Minggu sebagai hari terakhir pekan yang sama', () => {
    // 2026-12-06 adalah hari Minggu, bukan awal pekan baru
    const week = getCurrentWeekDates('2026-12-06');

    expect(week[0]).toBe('2026-11-30');
    expect(week[6]).toBe('2026-12-06');
  });

  it('benar saat pekan melintasi batas bulan dan tahun', () => {
    // 2027-01-01 adalah hari Jumat
    const week = getCurrentWeekDates('2027-01-01');

    expect(week[0]).toBe('2026-12-28');
    expect(week).toContain('2026-12-31');
    expect(week).toContain('2027-01-01');
    expect(week[6]).toBe('2027-01-03');
  });
});

describe('calculateLogStreak', () => {
  it('mengembalikan 0 bila belum ada logbook', () => {
    expect(calculateLogStreak([], '2026-12-04')).toBe(0);
  });

  it('menghitung hari berurutan mundur dari hari ini', () => {
    const streak = calculateLogStreak(
      ['2026-12-02', '2026-12-03', '2026-12-04'],
      '2026-12-04',
    );

    expect(streak).toBe(3);
  });

  it('belum memutus streak bila hari ini belum diisi', () => {
    // 2026-12-04 (Jumat) belum diisi, hitung mulai dari Kamis
    const streak = calculateLogStreak(
      ['2026-12-02', '2026-12-03'],
      '2026-12-04',
    );

    expect(streak).toBe(2);
  });

  it('melewati akhir pekan tanpa logbook', () => {
    // 2026-12-05 Sabtu & 2026-12-06 Minggu kosong, streak Jumat ke Senin utuh
    const streak = calculateLogStreak(
      ['2026-12-04', '2026-12-07'],
      '2026-12-07',
    );

    expect(streak).toBe(2);
  });

  it('memutus streak pada hari kerja yang kosong', () => {
    // 2026-12-03 (Kamis) kosong
    const streak = calculateLogStreak(
      ['2026-12-02', '2026-12-04'],
      '2026-12-04',
    );

    expect(streak).toBe(1);
  });

  it('ikut menghitung logbook yang diisi di akhir pekan', () => {
    const streak = calculateLogStreak(
      ['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'],
      '2026-12-07',
    );

    expect(streak).toBe(4);
  });
});

describe('WEEKDAY_SHORT_LABELS', () => {
  it('3 huruf, urut Senin-Minggu, dan unik (tidak rancu Sen/Sel/Sab)', () => {
    expect([...WEEKDAY_SHORT_LABELS]).toEqual([
      'Sen',
      'Sel',
      'Rab',
      'Kam',
      'Jum',
      'Sab',
      'Min',
    ]);
    expect(new Set(WEEKDAY_SHORT_LABELS).size).toBe(7);
  });

  it('cocok dengan getCurrentWeekDates: indeks 0 = Senin, 6 = Minggu', () => {
    const week = getCurrentWeekDates('2026-11-04'); // Rabu
    expect(parseLocalDate(week[0]).getDay()).toBe(1);
    expect(WEEKDAY_SHORT_LABELS[0]).toBe('Sen');
    expect(parseLocalDate(week[6]).getDay()).toBe(0);
    expect(WEEKDAY_SHORT_LABELS[6]).toBe('Min');
  });
});