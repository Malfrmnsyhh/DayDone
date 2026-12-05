import { describe, expect, it } from 'vitest';
import {
  darkColors,
  darkTheme,
  getTheme,
  lightColors,
  lightTheme,
  parseThemeMode,
  radius,
  resolveColorScheme,
  spacing,
} from '../constants/theme';

describe('resolveColorScheme', () => {
  it('menghormati pilihan eksplisit pengguna, mengabaikan tema OS', () => {
    expect(resolveColorScheme('light', 'dark')).toBe('light');
    expect(resolveColorScheme('dark', 'light')).toBe('dark');
  });

  it('mengikuti tema OS saat mode system', () => {
    expect(resolveColorScheme('system', 'dark')).toBe('dark');
    expect(resolveColorScheme('system', 'light')).toBe('light');
  });

  it('jatuh ke light bila OS tidak melaporkan tema', () => {
    expect(resolveColorScheme('system', null)).toBe('light');
    expect(resolveColorScheme('system', undefined)).toBe('light');
  });
});

describe('parseThemeMode', () => {
  it('menerima ketiga mode yang sah', () => {
    expect(parseThemeMode('light')).toBe('light');
    expect(parseThemeMode('dark')).toBe('dark');
    expect(parseThemeMode('system')).toBe('system');
  });

  it('mengembalikan system untuk nilai tersimpan yang rusak atau kosong', () => {
    expect(parseThemeMode(null)).toBe('system');
    expect(parseThemeMode(undefined)).toBe('system');
    expect(parseThemeMode('')).toBe('system');
    expect(parseThemeMode('Dark')).toBe('system');
    expect(parseThemeMode('{"mode":"dark"}')).toBe('system');
  });
});

describe('getTheme', () => {
  it('memetakan skema ke objek tema yang benar', () => {
    expect(getTheme('light')).toBe(lightTheme);
    expect(getTheme('dark')).toBe(darkTheme);
  });

  it('menyertakan token radius dan spacing di kedua tema', () => {
    expect(lightTheme.radius).toBe(radius);
    expect(darkTheme.spacing).toBe(spacing);
  });
});

describe('paritas token warna Light vs Dark', () => {
  it('setiap token Light punya padanan di Dark', () => {
    // Menjaga agar penambahan token baru tidak lupa override Dark-nya.
    expect(Object.keys(darkColors).sort()).toEqual(
      Object.keys(lightColors).sort(),
    );
  });

  it('tidak ada token warna yang bernilai kosong', () => {
    const allValues = [
      ...Object.values(lightColors),
      ...Object.values(darkColors),
    ];

    for (const value of allValues) {
      expect(value).toMatch(/^(#[0-9A-Fa-f]{6}|rgba?\()/);
    }
  });

  it('warna permukaan Dark benar-benar berbeda dari Light', () => {
    expect(darkColors.canvas).not.toBe(lightColors.canvas);
    expect(darkColors.card).not.toBe(lightColors.card);
    expect(darkColors.primary).not.toBe(lightColors.primary);
  });
});

describe('skala token', () => {
  it('radius konsentris naik secara monoton sampai pill', () => {
    expect(radius.xs).toBeLessThan(radius.sm);
    expect(radius.sm).toBeLessThan(radius.md);
    expect(radius.md).toBeLessThan(radius.bento);
    expect(radius.bento).toBeLessThan(radius.hero);
    expect(radius.pill).toBeGreaterThan(radius.hero);
  });

  it('spacing memakai kelipatan 4', () => {
    for (const value of Object.values(spacing)) {
      expect(value % 4).toBe(0);
    }
  });
});
