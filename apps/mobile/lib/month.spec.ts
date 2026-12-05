import { describe, expect, it } from 'vitest';
import { isValidMonthString, shiftLocalMonthString } from './month';

describe('shiftLocalMonthString', () => {
  it('bergerak maju dan mundur di dalam tahun yang sama', () => {
    expect(shiftLocalMonthString('2026-06', 1)).toBe('2026-07');
    expect(shiftLocalMonthString('2026-06', -1)).toBe('2026-05');
  });

  it('melintasi batas tahun dengan benar', () => {
    expect(shiftLocalMonthString('2026-12', 1)).toBe('2027-01');
    expect(shiftLocalMonthString('2026-01', -1)).toBe('2025-12');
  });

  it('menangani geseran lebih dari 12 bulan', () => {
    expect(shiftLocalMonthString('2026-03', 12)).toBe('2027-03');
    expect(shiftLocalMonthString('2026-03', -15)).toBe('2024-12');
  });

  it('tidak bergerak saat delta 0', () => {
    expect(shiftLocalMonthString('2026-11', 0)).toBe('2026-11');
  });

  it('selalu mengembalikan bulan dua digit', () => {
    expect(shiftLocalMonthString('2026-10', -1)).toBe('2026-09');
    expect(shiftLocalMonthString('2026-09', 1)).toBe('2026-10');
  });
});

describe('isValidMonthString', () => {
  it('menerima format YYYY-MM yang sah', () => {
    expect(isValidMonthString('2026-01')).toBe(true);
    expect(isValidMonthString('2026-12')).toBe(true);
  });

  it('menolak format atau nilai bulan yang salah', () => {
    expect(isValidMonthString('2026-13')).toBe(false);
    expect(isValidMonthString('2026-00')).toBe(false);
    expect(isValidMonthString('2026-1')).toBe(false);
    expect(isValidMonthString('2026/01')).toBe(false);
    expect(isValidMonthString('')).toBe(false);
  });
});
