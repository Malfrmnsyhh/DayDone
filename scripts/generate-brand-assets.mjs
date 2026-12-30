#!/usr/bin/env node
/**
 * Generator deterministik seluruh turunan asset brand DayDone (web & mobile)
 * dari satu sumber monogram vektor kanonis di `assets/brand/`.
 *
 * Cara menjalankan dari root repo:
 *   node scripts/generate-brand-assets.mjs
 *
 * Memakai `sharp` yang sudah terpasang di workspace (`apps/api/node_modules/sharp`)
 * sehingga tidak menambah dependency baru.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const sharp = require(resolve(ROOT_DIR, 'apps/api/node_modules/sharp'));

const MASTER_SVG_PATH = resolve(ROOT_DIR, 'assets/brand/daydone-logo-master.svg');
const MASTER_SVG = readFileSync(MASTER_SVG_PATH, 'utf8');

// Ekstrak path monogram DD dari elemen <path> master SVG agar tidak pernah drift.
const pathMatch = MASTER_SVG.match(/<path[\s\S]*?\bd="([^"]+)"/);
if (!pathMatch?.[1] || !pathMatch[1].startsWith('M')) {
  throw new Error('Tidak dapat menemukan path monogram DD di assets/brand/daydone-logo-master.svg');
}
const DD_MONOGRAM_PATH = pathMatch[1];

const BRAND_TOP = '#6352DF';
const BRAND_BOTTOM = '#5B4AD6';

function buildFullBleedAppIconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="dd-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${BRAND_TOP}" />
      <stop offset="100%" stop-color="${BRAND_BOTTOM}" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#dd-bg)" />
  <path fill="#FFFFFF" fill-rule="evenodd" d="${DD_MONOGRAM_PATH}" />
</svg>`;
}

function buildAdaptiveBackgroundSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="dd-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${BRAND_TOP}" />
      <stop offset="100%" stop-color="${BRAND_BOTTOM}" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#dd-bg)" />
</svg>`;
}

function buildAdaptiveMonogramSvg(fill, scale = 0.72) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <path fill="${fill}" fill-rule="evenodd" d="${DD_MONOGRAM_PATH}" />
  </g>
</svg>`;
}

function buildSplashTileSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="dd-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${BRAND_TOP}" />
      <stop offset="100%" stop-color="${BRAND_BOTTOM}" />
    </linearGradient>
  </defs>
  <g transform="translate(256 256) scale(0.68) translate(-256 -256)">
    <rect width="512" height="512" rx="128" fill="url(#dd-bg)" />
    <rect x="6" y="6" width="500" height="500" rx="122" fill="none" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="12" />
    <path fill="#FFFFFF" fill-rule="evenodd" d="${DD_MONOGRAM_PATH}" />
  </g>
</svg>`;
}

function buildWebFaviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="32" height="32">
  <defs>
    <linearGradient id="dd-fav-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${BRAND_TOP}" />
      <stop offset="100%" stop-color="${BRAND_BOTTOM}" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="128" fill="url(#dd-fav-bg)" />
  <path fill="#FFFFFF" fill-rule="evenodd" d="${DD_MONOGRAM_PATH}" />
</svg>
`;
}

async function renderPng(svgString, outputPath, size) {
  mkdirSync(dirname(outputPath), { recursive: true });
  await sharp(Buffer.from(svgString, 'utf8'), { density: 384 })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9, palette: false })
    .toFile(outputPath);
  const info = await sharp(outputPath).metadata();
  console.log(`Generated ${outputPath.replace(ROOT_DIR + '\\', '').replace(ROOT_DIR + '/', '')} (${info.width}x${info.height})`);
}

async function main() {
  // 1. Web derivatives
  const webFaviconSvgPath = resolve(ROOT_DIR, 'apps/web/public/favicon.svg');
  mkdirSync(dirname(webFaviconSvgPath), { recursive: true });
  writeFileSync(webFaviconSvgPath, buildWebFaviconSvg(), 'utf8');
  console.log('Generated apps/web/public/favicon.svg');

  await renderPng(MASTER_SVG, resolve(ROOT_DIR, 'apps/web/public/favicon-32x32.png'), 32);
  await renderPng(buildFullBleedAppIconSvg(), resolve(ROOT_DIR, 'apps/web/public/apple-touch-icon.png'), 180);

  // 2. Mobile derivatives (menggantikan seluruh asset template Expo)
  await renderPng(buildFullBleedAppIconSvg(), resolve(ROOT_DIR, 'apps/mobile/assets/images/icon.png'), 1024);
  await renderPng(buildAdaptiveMonogramSvg('#FFFFFF', 0.72), resolve(ROOT_DIR, 'apps/mobile/assets/images/android-icon-foreground.png'), 512);
  await renderPng(buildAdaptiveBackgroundSvg(), resolve(ROOT_DIR, 'apps/mobile/assets/images/android-icon-background.png'), 512);
  await renderPng(buildAdaptiveMonogramSvg('#000000', 0.72), resolve(ROOT_DIR, 'apps/mobile/assets/images/android-icon-monochrome.png'), 432);
  await renderPng(buildSplashTileSvg(), resolve(ROOT_DIR, 'apps/mobile/assets/images/splash-icon.png'), 1024);
  await renderPng(MASTER_SVG, resolve(ROOT_DIR, 'apps/mobile/assets/images/favicon.png'), 48);
  // Glyph monokrom putih untuk komponen BrandMark in-app mobile (diwarnai via tintColor token tema)
  await renderPng(buildAdaptiveMonogramSvg('#FFFFFF', 1), resolve(ROOT_DIR, 'apps/mobile/assets/images/brand-mark-glyph.png'), 192);
}

await main();
