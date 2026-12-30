import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DAYDONE_MONOGRAM_PATH } from '../components/ui/brand-mark.js';

const REPO_ROOT = resolve(process.cwd(), '../..');
const WEB_ROOT = resolve(REPO_ROOT, 'apps/web');
const MOBILE_ROOT = resolve(REPO_ROOT, 'apps/mobile');
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = readFileSync(filePath);
  expect(buf.subarray(0, 8).equals(PNG_SIGNATURE), filePath).toBe(true);
  expect(buf.subarray(12, 16).toString('ascii'), filePath).toBe('IHDR');
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe('Integritas master logo & asset brand DayDone lintas platform', () => {
  it('ketiga master SVG memakai path monogram DD kanonis dan bebas elemen <text>', () => {
    const masterFiles = [
      'assets/brand/daydone-logo-master.svg',
      'assets/brand/daydone-logo-dark.svg',
      'assets/brand/daydone-logo-monochrome.svg',
    ];

    for (const relPath of masterFiles) {
      const svg = readFileSync(resolve(REPO_ROOT, relPath), 'utf8');
      expect(svg, relPath).toContain(DAYDONE_MONOGRAM_PATH);
      expect(svg, relPath).not.toMatch(/<text\b/i);
    }
  });

  it('favicon.svg web diturunkan dari path monogram DD kanonis tanpa ketergantungan font', () => {
    const faviconSvg = readFileSync(resolve(WEB_ROOT, 'public/favicon.svg'), 'utf8');
    expect(faviconSvg).toContain(DAYDONE_MONOGRAM_PATH);
    expect(faviconSvg).not.toMatch(/<text\b/i);
  });

  it('turunan PNG favicon & apple-touch-icon web valid dengan dimensi yang diharapkan', () => {
    expect(readPngDimensions(resolve(WEB_ROOT, 'public/favicon-32x32.png'))).toEqual({
      width: 32,
      height: 32,
    });
    expect(readPngDimensions(resolve(WEB_ROOT, 'public/apple-touch-icon.png'))).toEqual({
      width: 180,
      height: 180,
    });
  });

  it('seluruh turunan PNG mobile (ikon, adaptive icon, splash, favicon, glyph) valid dengan dimensi standar', () => {
    const expectedMobilePngs: Array<[string, number, number]> = [
      ['assets/images/icon.png', 1024, 1024],
      ['assets/images/android-icon-foreground.png', 512, 512],
      ['assets/images/android-icon-background.png', 512, 512],
      ['assets/images/android-icon-monochrome.png', 432, 432],
      ['assets/images/splash-icon.png', 1024, 1024],
      ['assets/images/favicon.png', 48, 48],
      ['assets/images/brand-mark-glyph.png', 192, 192],
    ];

    for (const [relPath, width, height] of expectedMobilePngs) {
      expect(readPngDimensions(resolve(MOBILE_ROOT, relPath))).toEqual({
        width,
        height,
      });
    }
  });

  it('index.html web mereferensikan favicon SVG, favicon PNG 32x32, dan apple-touch-icon', () => {
    const indexHtml = readFileSync(resolve(WEB_ROOT, 'index.html'), 'utf8');
    expect(indexHtml).toContain('href="/favicon.svg"');
    expect(indexHtml).toContain('href="/favicon-32x32.png"');
    expect(indexHtml).toContain('href="/apple-touch-icon.png"');
  });
});
