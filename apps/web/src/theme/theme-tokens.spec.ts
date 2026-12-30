import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { darkColors, lightColors } from '../../../mobile/constants/theme.js';

const CURRENT_DIR = dirname(fileURLToPath(import.meta.url));
const WEB_INDEX_CSS_PATH = resolve(CURRENT_DIR, '../index.css');
const CSS_SOURCE = readFileSync(WEB_INDEX_CSS_PATH, 'utf8');

function extractCssVars(blockBody: string): Record<string, string> {
  const vars: Record<string, string> = {};
  const regex = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  for (const match of blockBody.matchAll(regex)) {
    vars[match[1]] = match[2].trim();
  }
  return vars;
}

function getBlockBody(source: string, selectorRegex: RegExp): string {
  const match = source.match(selectorRegex);
  if (!match?.[1]) {
    throw new Error(`Blok CSS tidak ditemukan untuk pola ${selectorRegex}`);
  }
  return match[1];
}

const ROOT_VARS = extractCssVars(getBlockBody(CSS_SOURCE, /:root\s*\{([\s\S]*?)\n\}/));
const THEME_VARS = extractCssVars(getBlockBody(CSS_SOURCE, /@theme\s*\{([\s\S]*?)\n\}/));
const DARK_VARS = extractCssVars(
  getBlockBody(CSS_SOURCE, /\[data-theme="Dark"\]\s*\{([\s\S]*?)\n\}/),
);

const WEB_LIGHT: Record<string, string> = { ...ROOT_VARS, ...THEME_VARS };
const WEB_DARK: Record<string, string> = { ...WEB_LIGHT, ...DARK_VARS };

/** Pemetaan 1:1 token semantik mobile ke CSS custom property web. */
const MOBILE_TO_WEB_TOKEN_MAP: Record<keyof typeof lightColors, string> = {
  canvas: '--color-canvas',
  card: '--color-card',
  surfaceSubtle: '--color-surface-subtle',
  dock: '--color-dock',
  dockActive: '--color-dock-active',
  pillGlass: '--color-pill-glass',
  primary: '--color-primary',
  secondary: '--color-secondary',
  muted: '--color-muted',
  disabledInk: '--color-disabled-ink',
  inverse: '--color-inverse',
  onSolid: '--color-on-solid',
  actionPrimaryBg: '--color-action-primary-bg',
  actionPrimaryInk: '--color-action-primary-ink',
  selectedBg: '--color-selected-bg',
  selectedInk: '--color-selected-ink',
  selectedBorder: '--color-selected-border',
  logoBg: '--color-logo-bg',
  logoInk: '--color-logo-ink',
  logoBorder: '--color-logo-border',
  borderSubtle: '--color-border-subtle',
  borderDefault: '--color-default',
  borderStrong: '--color-strong',
  heroBg: '--color-hero-bg',
  heroBorder: '--color-hero-border',
  heroPeriwinkle: '--color-hero-periwinkle',
  bentoPeriwinkleBorder: '--color-bento-periwinkle-border',
  bentoPeriwinkleInk: '--color-bento-periwinkle-ink',
  accent: '--color-accent',
  bentoAmber: '--color-amber',
  bentoAmberBorder: '--color-bento-amber-border',
  bentoAmberInk: '--color-bento-amber-ink',
  bentoSky: '--color-sky',
  bentoSkyBorder: '--color-bento-sky-border',
  bentoSkyInk: '--color-bento-sky-ink',
  bentoLilac: '--color-lilac',
  bentoLilacBorder: '--color-bento-lilac-border',
  bentoLilacInk: '--color-bento-lilac-ink',
  calendarTodayBg: '--color-calendar-today-bg',
  calendarTodayBorder: '--color-calendar-today-border',
  calendarTodayInk: '--color-calendar-today-ink',
  successBg: '--color-success-bg',
  successBorder: '--color-success-border',
  successInk: '--color-success-ink',
  successSolid: '--color-success-solid',
  successSolidInk: '--color-success-solid-ink',
  warningBg: '--color-warning-bg',
  warningBorder: '--color-warning-border',
  warningInk: '--color-warning-ink',
  warningSolid: '--color-warning-solid',
  warningSolidInk: '--color-warning-solid-ink',
  dangerBg: '--color-danger-bg',
  dangerBorder: '--color-danger-border',
  dangerInk: '--color-danger-ink',
  dangerSolid: '--color-danger-solid',
};

function relativeLuminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const [hi, lo] = [relativeLuminance(hexA), relativeLuminance(hexB)].sort(
    (a, b) => b - a,
  );
  return (hi + 0.05) / (lo + 0.05);
}

describe('DayDone theme tokens (Light & Dark redesign)', () => {
  it('menjaga paritas semantik 1:1 antara token web index.css dan mobile theme.ts', () => {
    for (const [mobileKey, cssVar] of Object.entries(MOBILE_TO_WEB_TOKEN_MAP)) {
      const key = mobileKey as keyof typeof lightColors;
      expect(WEB_LIGHT[cssVar], `Light token drift pada ${cssVar}`).toBe(
        lightColors[key],
      );
      expect(WEB_DARK[cssVar], `Dark token drift pada ${cssVar}`).toBe(
        darkColors[key],
      );
    }
  });

  it('memisahkan primary action, selected state, logo, dan hero di Dark Mode tanpa blok putih menyilaukan', () => {
    const pureWhiteish = new Set(['#FFFFFF', '#F8FAFC', '#F1F5F9']);

    expect(pureWhiteish.has(WEB_DARK['--color-action-primary-bg'])).toBe(false);
    expect(pureWhiteish.has(WEB_DARK['--color-selected-bg'])).toBe(false);
    expect(pureWhiteish.has(WEB_DARK['--color-logo-bg'])).toBe(false);
    expect(pureWhiteish.has(WEB_DARK['--color-dock'])).toBe(false);
    expect(pureWhiteish.has(WEB_DARK['--color-hero-bg'])).toBe(false);

    // Primary action dan selected state memakai latar berbeda secara visual
    expect(WEB_DARK['--color-action-primary-bg']).not.toBe(
      WEB_DARK['--color-selected-bg'],
    );
  });

  it('menjaga tangga elevasi permukaan Dark Mode (canvas < card < surfaceSubtle)', () => {
    const canvasL = relativeLuminance(WEB_DARK['--color-canvas']);
    const cardL = relativeLuminance(WEB_DARK['--color-card']);
    const subtleL = relativeLuminance(WEB_DARK['--color-surface-subtle']);
    const borderL = relativeLuminance(WEB_DARK['--color-border-subtle']);

    expect(canvasL).toBeLessThan(cardL);
    expect(cardL).toBeLessThan(subtleL);
    expect(borderL).toBeGreaterThan(cardL);
  });

  it('memenuhi kontras WCAG AA (>= 4.5:1) pada seluruh pasangan teks kecil Light & Dark', () => {
    const pairs: Array<[string, string, string]> = [
      ['primary on canvas', '--color-primary', '--color-canvas'],
      ['primary on card', '--color-primary', '--color-card'],
      ['secondary on card', '--color-secondary', '--color-card'],
      ['muted on card', '--color-muted', '--color-card'],
      ['muted on surfaceSubtle', '--color-muted', '--color-surface-subtle'],
      ['disabledInk on surfaceSubtle', '--color-disabled-ink', '--color-surface-subtle'],
      ['actionPrimary', '--color-action-primary-ink', '--color-action-primary-bg'],
      ['selected state', '--color-selected-ink', '--color-selected-bg'],
      ['brand logo DD', '--color-logo-ink', '--color-logo-bg'],
      ['hero banner', '--color-primary', '--color-hero-bg'],
      ['bento periwinkle', '--color-bento-periwinkle-ink', '--color-hero-periwinkle'],
      ['bento amber', '--color-bento-amber-ink', '--color-amber'],
      ['bento sky', '--color-bento-sky-ink', '--color-sky'],
      ['bento lilac', '--color-bento-lilac-ink', '--color-lilac'],
      ['calendar today', '--color-calendar-today-ink', '--color-calendar-today-bg'],
      ['success badge/card', '--color-success-ink', '--color-success-bg'],
      ['success solid CTA', '--color-success-solid-ink', '--color-success-solid'],
      ['warning/missing-day pill', '--color-warning-ink', '--color-warning-bg'],
      ['warning solid CTA', '--color-warning-solid-ink', '--color-warning-solid'],
      ['danger badge/card', '--color-danger-ink', '--color-danger-bg'],
      ['danger solid CTA', '--color-on-solid', '--color-danger-solid'],
    ];

    for (const [modeLabel, palette] of [
      ['Light', WEB_LIGHT],
      ['Dark', WEB_DARK],
    ] as const) {
      for (const [name, fgKey, bgKey] of pairs) {
        const ratio = contrastRatio(palette[fgKey], palette[bgKey]);
        expect(
          ratio,
          `${modeLabel} · ${name} (${palette[fgKey]} on ${palette[bgKey]}) hanya ${ratio.toFixed(2)}:1`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('tidak meregresi palet inti Light Mode', () => {
    expect(WEB_LIGHT['--color-canvas']).toBe('#F8F9FC');
    expect(WEB_LIGHT['--color-card']).toBe('#FFFFFF');
    expect(WEB_LIGHT['--color-primary']).toBe('#111827');
    expect(WEB_LIGHT['--color-hero-bg']).toBe('#B8AAFF');
    expect(WEB_LIGHT['--color-amber']).toBe('#FFC266');
    expect(WEB_LIGHT['--color-sky']).toBe('#ADD3FF');
    expect(WEB_LIGHT['--color-lilac']).toBe('#F6B0EA');
    expect(WEB_LIGHT['--color-accent']).toBe('#5B4AD6');
  });
});
