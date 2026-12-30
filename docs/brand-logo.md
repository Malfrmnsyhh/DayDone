# Panduan Asset Logo DayDone (Web & Mobile)

Dokumen ini mencatat sumber kebenaran (*single source of truth*) logo **DayDone** serta lokasi asset turunannya di web (`apps/web`).

## 1. Sumber Logo Kanonis (`apps/mobile/assets/images/`)

Logo resmi DayDone adalah **mark caret/A biru** yang sudah menjadi identitas aplikasi Android/mobile di `apps/mobile/assets/images/`:

| File Sumber (Mobile) | Ukuran | Fungsi di Mobile |
|---|---|---|
| `apps/mobile/assets/images/icon.png` | `1024×1024` | Ikon aplikasi utama Expo / Android / iOS |
| `apps/mobile/assets/images/android-icon-foreground.png` | `512×512` | Layer foreground transparan caret/A biru (adaptive icon Android) |
| `apps/mobile/assets/images/android-icon-background.png` | `512×512` | Layer background biru muda `#E6F4FE` (adaptive icon Android) |
| `apps/mobile/assets/images/android-icon-monochrome.png` | `432×432` | Ikon monokrom Android |
| `apps/mobile/assets/images/splash-icon.png` | `1024×1024` | Splash screen Expo |
| `apps/mobile/assets/images/favicon.png` | `48×48` | Favicon solid caret/A biru di atas tile `#E6F4FE` |

> **Catatan:** Asset di `apps/mobile/assets/images/` dan `apps/mobile/app.json` adalah sumber utama dan tidak boleh diganti ke monogram `DD`.

## 2. Asset Turunan Lokal Web (`apps/web/`)

Aplikasi web **tidak** mengimpor file gambar secara langsung dari `apps/mobile/` agar batas antar-paket monorepo tetap bersih dan stabil saat build. Seluruh turunan web disimpan mandiri di dalam `apps/web/`:

| File Turunan (Web) | Ukuran | Sumber Mobile | Kegunaan di Web |
|---|---|---|---|
| `apps/web/src/assets/daydone-logo-mark.png` | `128×128` | `android-icon-foreground.png` (dipangkas margin safe-zone) | Mark transparan untuk komponen `<BrandMark />` di sidebar, header mobile, drawer, login, dan loading screen |
| `apps/web/public/favicon.png` | `48×48` | Salinan langsung `favicon.png` mobile | Favicon utama browser |
| `apps/web/public/favicon-32x32.png` | `32×32` | Turunan dari `favicon.png` mobile | Favicon tab browser standar |
| `apps/web/public/favicon-16x16.png` | `16×16` | Turunan dari `favicon.png` mobile | Favicon tab browser ukuran kecil |
| `apps/web/public/apple-touch-icon.png` | `180×180` | Turunan dari `icon.png` mobile | Ikon bookmark / layar utama iOS & Safari |

## 3. Komponen Web, Tema Light/Dark & Aksesibilitas

Gunakan komponen bersama `apps/web/src/components/ui/brand-mark.tsx` (`<BrandMark />`) di seluruh permukaan web:

- **Lokasi pemakaian:** sidebar desktop, header layar sempit, drawer mobile (`app-layout.tsx`), halaman login (`login-page.tsx`), dan layar pemuatan (`loading-screen.tsx`).
- **Adaptasi Light & Dark Mode:** mark caret/A biru diletakkan di dalam tile adaptif bertoken CSS (`apps/web/src/index.css`):
  - **Light Mode:** `--color-brand-tile-bg: #E6F4FE` (selaras dengan `android.adaptiveIcon.backgroundColor`) dan `--color-brand-tile-border: #B6DCFA`.
  - **Dark Mode:** `--color-brand-tile-bg: #13233A` dan `--color-brand-tile-border: #2B5286` agar logo caret biru tetap kontras dan nyaman dilihat tanpa blok putih menyilaukan.
- **Aksesibilitas:**
  - `decorative` (default `true`): `aria-hidden="true"` dan `<img alt="" />` saat tampil berdampingan dengan teks `"DayDone"` sehingga screen reader tidak membacanya berulang.
  - `decorative={false}` dengan `label="Logo DayDone"`: mengekspose `<img alt="Logo DayDone" />` saat logo berdiri sendiri seperti pada `LoadingScreen`.

## 4. Cara Sinkronisasi Ulang Asset Web dari Sumber Mobile

Bila suatu saat asset logo di `apps/mobile/assets/images/` diperbarui, jalankan script sinkronisasi satu arah (read-only terhadap mobile, memakai `sharp` workspace tanpa dependency baru) dari root repo `DayDone/`:

```bash
node scripts/sync-web-brand-assets.mjs
```

Lalu verifikasi integritas asset dan seluruh test web:

```bash
pnpm --filter web exec vitest run src/components/ui/brand-mark.spec.tsx src/theme/brand-assets.spec.ts
pnpm lint
pnpm build
pnpm test
```
