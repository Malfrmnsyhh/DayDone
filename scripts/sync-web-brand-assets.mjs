#!/usr/bin/env node
/**
 * Menurunkan asset logo & favicon web (`apps/web/`) dari sumber logo kanonis
 * Android/mobile di `apps/mobile/assets/images/` (caret/A biru).
 *
 * Script ini BERSIFAT READ-ONLY terhadap `apps/mobile/assets/images/` —
 * hanya menulis output turunan ke `apps/web/src/assets/` dan `apps/web/public/`.
 *
 * Cara menjalankan dari root repo:
 *   node scripts/sync-web-brand-assets.mjs
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const sharp = require(resolve(ROOT_DIR, 'apps/api/node_modules/sharp'));

const MOBILE_IMAGES_DIR = resolve(ROOT_DIR, 'apps/mobile/assets/images');
const WEB_ASSETS_DIR = resolve(ROOT_DIR, 'apps/web/src/assets');
const WEB_PUBLIC_DIR = resolve(ROOT_DIR, 'apps/web/public');

const SOURCE_FOREGROUND = resolve(MOBILE_IMAGES_DIR, 'android-icon-foreground.png');
const SOURCE_ICON = resolve(MOBILE_IMAGES_DIR, 'icon.png');
const SOURCE_FAVICON = resolve(MOBILE_IMAGES_DIR, 'favicon.png');

async function buildWebLogoMark() {
  mkdirSync(WEB_ASSETS_DIR, { recursive: true });
  const outputPath = resolve(WEB_ASSETS_DIR, 'daydone-logo-mark.png');

  // Pangkas margin safe-zone adaptive icon Android yang berlebih agar mark caret/A biru
  // proporsional pada ukuran tile UI web (36px–48px) tanpa memotong bayangan halusnya.
  const trimmed = await sharp(SOURCE_FOREGROUND).trim({ threshold: 4 }).toBuffer();

  const innerSize = 104;
  const canvasSize = 128;
  const resizedMark = await sharp(trimmed)
    .resize(innerSize, innerSize, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      kernel: sharp.kernel.lanczos3,
    })
    .png({ compressionLevel: 9 })
    .toBuffer();

  await sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: resizedMark, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(outputPath);

  const info = await sharp(outputPath).metadata();
  console.log(`Generated apps/web/src/assets/daydone-logo-mark.png (${info.width}x${info.height})`);
}

async function buildWebFavicons() {
  mkdirSync(WEB_PUBLIC_DIR, { recursive: true });

  // 48x48: salinan langsung dari favicon mobile (caret/A biru tajam di atas tile #E6F4FE)
  const favicon48Path = resolve(WEB_PUBLIC_DIR, 'favicon.png');
  copyFileSync(SOURCE_FAVICON, favicon48Path);
  const info48 = await sharp(favicon48Path).metadata();
  console.log(`Generated apps/web/public/favicon.png (${info48.width}x${info48.height})`);

  // 32x32 dan 16x16: turunan tajam dari favicon.png mobile tanpa sharpen agar sudut transparan bebas artefak
  for (const size of [32, 16]) {
    const outPath = resolve(WEB_PUBLIC_DIR, `favicon-${size}x${size}.png`);
    await sharp(SOURCE_FAVICON)
      .resize(size, size, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
        kernel: sharp.kernel.lanczos3,
      })
      .png({ compressionLevel: 9 })
      .toFile(outPath);
    const info = await sharp(outPath).metadata();
    console.log(`Generated apps/web/public/favicon-${size}x${size}.png (${info.width}x${info.height})`);
  }

  // 180x180 apple-touch-icon full-bleed dari icon.png Android/iOS
  const appleTouchPath = resolve(WEB_PUBLIC_DIR, 'apple-touch-icon.png');
  await sharp(SOURCE_ICON)
    .resize(180, 180, {
      fit: 'cover',
      kernel: sharp.kernel.lanczos3,
    })
    .png({ compressionLevel: 9 })
    .toFile(appleTouchPath);
  const infoApple = await sharp(appleTouchPath).metadata();
  console.log(`Generated apps/web/public/apple-touch-icon.png (${infoApple.width}x${infoApple.height})`);
}

async function main() {
  await buildWebLogoMark();
  await buildWebFavicons();
}

await main();
