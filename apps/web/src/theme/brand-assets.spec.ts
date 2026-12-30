import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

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

describe('Integritas logo Android & asset brand web DayDone', () => {
  it('asset sumber Android/mobile utuh dengan dimensi asli dan konfigurasi app.json asli', () => {
    const expectedMobileAssets: Array<[string, number, number]> = [
      ['assets/images/icon.png', 1024, 1024],
      ['assets/images/android-icon-foreground.png', 512, 512],
      ['assets/images/android-icon-background.png', 512, 512],
      ['assets/images/android-icon-monochrome.png', 432, 432],
      ['assets/images/splash-icon.png', 1024, 1024],
      ['assets/images/favicon.png', 48, 48],
    ];

    for (const [relPath, width, height] of expectedMobileAssets) {
      expect(readPngDimensions(resolve(MOBILE_ROOT, relPath))).toEqual({
        width,
        height,
      });
    }

    const appJson = JSON.parse(
      readFileSync(resolve(MOBILE_ROOT, 'app.json'), 'utf8'),
    ) as {
      expo: {
        scheme: string;
        ios: { bundleIdentifier: string };
        android: {
          package: string;
          permissions: string[];
          adaptiveIcon: { backgroundColor: string };
        };
      };
    };

    expect(appJson.expo.android.adaptiveIcon.backgroundColor).toBe('#E6F4FE');
    expect(appJson.expo.ios.bundleIdentifier).toBe('app.daydone.mobile');
    expect(appJson.expo.android.package).toBe('app.daydone.mobile');
    expect(appJson.expo.scheme).toBe('daydone');
    expect(appJson.expo.android.permissions).toEqual([
      'android.permission.CAMERA',
      'android.permission.READ_MEDIA_IMAGES',
    ]);
  });

  it('turunan logo & favicon lokal web valid dengan dimensi yang diharapkan dan selaras dengan favicon mobile', () => {
    expect(
      readPngDimensions(resolve(WEB_ROOT, 'src/assets/daydone-logo-mark.png')),
    ).toEqual({ width: 128, height: 128 });
    expect(readPngDimensions(resolve(WEB_ROOT, 'public/favicon.png'))).toEqual({
      width: 48,
      height: 48,
    });
    expect(
      readPngDimensions(resolve(WEB_ROOT, 'public/favicon-32x32.png')),
    ).toEqual({ width: 32, height: 32 });
    expect(
      readPngDimensions(resolve(WEB_ROOT, 'public/favicon-16x16.png')),
    ).toEqual({ width: 16, height: 16 });
    expect(
      readPngDimensions(resolve(WEB_ROOT, 'public/apple-touch-icon.png')),
    ).toEqual({ width: 180, height: 180 });

    const mobileFavicon = readFileSync(
      resolve(MOBILE_ROOT, 'assets/images/favicon.png'),
    );
    const webFavicon = readFileSync(resolve(WEB_ROOT, 'public/favicon.png'));
    expect(webFavicon.equals(mobileFavicon)).toBe(true);
  });

  it('index.html web mereferensikan favicon PNG logo Android & apple-touch-icon (bukan favicon.svg DD)', () => {
    const indexHtml = readFileSync(resolve(WEB_ROOT, 'index.html'), 'utf8');
    expect(indexHtml).toContain('href="/favicon.png"');
    expect(indexHtml).toContain('href="/favicon-32x32.png"');
    expect(indexHtml).toContain('href="/favicon-16x16.png"');
    expect(indexHtml).toContain('href="/apple-touch-icon.png"');
    expect(indexHtml).not.toContain('favicon.svg');
  });

  it('tidak menyisakan master/generator/favicon logo DD yang telah di-rollback', () => {
    expect(existsSync(resolve(WEB_ROOT, 'public/favicon.svg'))).toBe(false);
    expect(existsSync(resolve(REPO_ROOT, 'assets/brand/daydone-logo-master.svg'))).toBe(
      false,
    );
    expect(existsSync(resolve(REPO_ROOT, 'scripts/generate-brand-assets.mjs'))).toBe(
      false,
    );
    expect(
      existsSync(resolve(MOBILE_ROOT, 'assets/images/brand-mark-glyph.png')),
    ).toBe(false);
  });

  it('token tile brand-mark web mendukung Light (#E6F4FE) dan Dark tanpa latar putih menyilaukan', () => {
    const css = readFileSync(resolve(WEB_ROOT, 'src/index.css'), 'utf8');
    expect(css).toContain('--color-brand-tile-bg: #E6F4FE;');
    expect(css).toContain('--color-brand-tile-bg: #13233A;');
  });
});
