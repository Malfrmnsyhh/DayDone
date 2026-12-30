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

  it('memisahkan primary action, selected state, logo, dan hero di Dark Mode tanpa putih menyilaukan', () => {
    const pureWhiteish = new Set(['#FFFFFF', '#F8FAFC', '#F1F5F9']);
    expect(pureWhiteish.has(darkColors.actionPrimaryBg)).toBe(false);
    expect(pureWhiteish.has(darkColors.selectedBg)).toBe(false);
    expect(pureWhiteish.has(darkColors.logoBg)).toBe(false);
    expect(pureWhiteish.has(darkColors.dock)).toBe(false);
    expect(pureWhiteish.has(darkColors.heroBg)).toBe(false);
    expect(darkColors.actionPrimaryBg).not.toBe(darkColors.selectedBg);
  });

  it('memenuhi rasio kontras WCAG AA (>= 4.5:1) pada pasangan teks utama dan kecil', () => {
    const luminance = (hex: string): number => {
      const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: string, b: string): number => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };

    for (const colors of [lightColors, darkColors]) {
      const pairs: Array<[string, string]> = [
        [colors.primary, colors.canvas],
        [colors.primary, colors.card],
        [colors.muted, colors.card],
        [colors.muted, colors.surfaceSubtle],
        [colors.disabledInk, colors.surfaceSubtle],
        [colors.actionPrimaryInk, colors.actionPrimaryBg],
        [colors.selectedInk, colors.selectedBg],
        [colors.logoInk, colors.logoBg],
        [colors.primary, colors.heroBg],
        [colors.bentoPeriwinkleInk, colors.heroPeriwinkle],
        [colors.bentoAmberInk, colors.bentoAmber],
        [colors.bentoSkyInk, colors.bentoSky],
        [colors.bentoLilacInk, colors.bentoLilac],
        [colors.calendarTodayInk, colors.calendarTodayBg],
        [colors.warningInk, colors.warningBg],
        [colors.warningSolidInk, colors.warningSolid],
        [colors.successInk, colors.successBg],
        [colors.successSolidInk, colors.successSolid],
        [colors.dangerInk, colors.dangerBg],
        [colors.onSolid, colors.dangerSolid],
      ];

      for (const [fg, bg] of pairs) {
        expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
      }
    }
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
