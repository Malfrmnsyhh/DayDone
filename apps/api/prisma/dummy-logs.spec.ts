import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SEED_MONTHS,
  SeedArgsError,
  createRng,
  generateCreatedAt,
  generateDescription,
  getWeekdaysInMonth,
  parseSeedArgs,
} from './dummy-logs.js';

describe('parseSeedArgs', () => {
  it('email wajib, months default 3 bulan, dryRun default false', () => {
    const args = parseSeedArgs(['--email=a@example.com']);
    expect(args).toEqual({
      email: 'a@example.com',
      months: [...DEFAULT_SEED_MONTHS],
      dryRun: false,
    });
    expect([...DEFAULT_SEED_MONTHS]).toEqual(['2026-09', '2026-10', '2026-11']);
  });

  it('membaca --months, --dry-run, dan mengabaikan token "--"', () => {
    const args = parseSeedArgs([
      '--',
      '--email=a@example.com',
      '--months=2026-10, 2026-11,2026-10',
      '--dry-run',
    ]);
    expect(args.months).toEqual(['2026-10', '2026-11']);
    expect(args.dryRun).toBe(true);
  });

  it('menolak email kosong/hilang dengan pesan jelas', () => {
    expect(() => parseSeedArgs([])).toThrow(SeedArgsError);
    expect(() => parseSeedArgs(['--email='])).toThrow(/--email/);
  });

  it('menolak bulan tidak valid, months kosong, dan argumen asing', () => {
    expect(() => parseSeedArgs(['--email=a@b.c', '--months=2026-13'])).toThrow(
      /Format bulan/,
    );
    expect(() => parseSeedArgs(['--email=a@b.c', '--months=november'])).toThrow(
      SeedArgsError,
    );
    expect(() => parseSeedArgs(['--email=a@b.c', '--months='])).toThrow(
      /tidak boleh kosong/,
    );
    expect(() => parseSeedArgs(['--email=a@b.c', '--hapus'])).toThrow(
      /tidak dikenal/,
    );
  });
});

describe('getWeekdaysInMonth', () => {
  it('hanya Senin–Jumat, urut naik (November 2026 = 21 hari kerja)', () => {
    const days = getWeekdaysInMonth('2026-11');
    expect(days).toHaveLength(21);
    expect(days[0]).toBe('2026-11-02'); // Senin
    expect(days.at(-1)).toBe('2026-11-30'); // Senin
    expect(days).not.toContain('2026-11-01'); // Minggu
    expect(days).not.toContain('2026-11-07'); // Sabtu
    for (const d of days) {
      const weekday = new Date(`${d}T00:00:00Z`).getUTCDay();
      expect(weekday).toBeGreaterThanOrEqual(1);
      expect(weekday).toBeLessThanOrEqual(5);
    }
  });

  it('Februari kabisat 2028 = 21 hari kerja; Desember berakhir di tanggal 31', () => {
    expect(getWeekdaysInMonth('2028-02')).toHaveLength(21);
    expect(getWeekdaysInMonth('2026-12').at(-1)).toBe('2026-12-31');
  });
});

describe('generator deterministik', () => {
  it('createRng: nilai 0..1 dan reproducible per seed', () => {
    const a = createRng('x');
    const b = createRng('x');
    const seqA = [a(), a(), a()];
    expect(seqA).toEqual([b(), b(), b()]);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
    expect(createRng('y')()).not.toBe(createRng('x')());
  });

  it('generateDescription: deterministik, panjang aman, bervariasi antar tanggal', () => {
    const d = generateDescription('2026-11-02');
    expect(generateDescription('2026-11-02')).toBe(d);
    expect(d.split('. ').length).toBeGreaterThanOrEqual(2);
    expect(d.length).toBeLessThanOrEqual(5000);
    const distinct = new Set(
      getWeekdaysInMonth('2026-11').map(generateDescription),
    );
    expect(distinct.size).toBeGreaterThan(15);
  });

  it('generateCreatedAt: selalu 09:00–17:30 WIB pada tanggal yang sama', () => {
    for (const date of getWeekdaysInMonth('2026-10')) {
      const at = generateCreatedAt(date);
      const wib = new Date(at.getTime() + 7 * 3600_000);
      const minutes = wib.getUTCHours() * 60 + wib.getUTCMinutes();
      expect(minutes).toBeGreaterThanOrEqual(9 * 60);
      expect(minutes).toBeLessThanOrEqual(17 * 60 + 30);
      expect(wib.toISOString().slice(0, 10)).toBe(date);
    }
  });
});
