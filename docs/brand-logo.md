# Panduan Master Logo & Regenerasi Asset Brand DayDone

Dokumen ini menjadi sumber kebenaran (*single source of truth*) untuk identitas logo **DayDone** di seluruh permukaan web (`apps/web`) dan mobile (`apps/mobile`).

## 1. Identitas Kanonis

Logo resmi DayDone adalah **tile monogram geometris `DD`** dengan sudut melengkung konsentris (`rx="128"` pada kanvas `512×512`) tanpa elemen `<text>` sehingga hasil render tajam dan identik di seluruh sistem operasi tanpa ketergantungan font sistem.

> **Penting:** Asset template bawaan Expo (caret/A biru, garis blueprint, grid, atau lingkaran abu-abu) **bukan** identitas DayDone dan tidak boleh digunakan kembali di web maupun mobile.

### Lokasi Master SVG (`assets/brand/`)

| File Master | Ukuran | Varian & Kegunaan |
|---|---|---|
| `assets/brand/daydone-logo-master.svg` | `512×512` | Master utama (Light / full-color): latar gradien brand ungu `#6352DF` → `#5B4AD6`, garis tepi lembut `#FFFFFF` 16%, monogram `DD` putih `#FFFFFF`. |
| `assets/brand/daydone-logo-dark.svg` | `512×512` | Varian Dark Mode in-app: latar `#231D4B`, border `#6352DF`, monogram `DD` `#EDE9FE`. |
| `assets/brand/daydone-logo-monochrome.svg` | `512×512` | Varian monokrom satu warna (`#111827`), diskalakan `0.72×` di tengah kanvas agar berada penuh di dalam *safe zone* Android Adaptive Icon. |

## 2. Warna, Clear Space, Safe Zone & Ukuran Minimum

### Palet Warna Brand Logo

| Varian | Background | Border | Monogram `DD` | Kontras Monogram |
|---|---|---|---|---|
| **Primary / Static Icon** | `#6352DF` → `#5B4AD6` | `rgba(255,255,255,0.16)` | `#FFFFFF` | ≥ 5.8:1 (WCAG AA) |
| **In-App Light (`logoBg` / `logoInk`)** | `#5B4AD6` (`--color-logo-bg`) | `#4B3AC6` (`--color-logo-border`) | `#FFFFFF` (`--color-logo-ink`) | ≥ 6.1:1 (WCAG AA) |
| **In-App Dark (`logoBg` / `logoInk`)** | `#231D4B` (`--color-logo-bg`) | `#6352DF` (`--color-logo-border`) | `#EDE9FE` (`--color-logo-ink`) | ≥ 11.7:1 (WCAG AAA) |
| **Splash Light / Dark Canvas** | `#F8F9FC` (Light) / `#090D16` (Dark) | — | Tile master `0.68×` di tengah | Terbaca di kedua tema |
| **Android Monochrome** | Transparan | — | `#000000` (diwarnai sistem) | Mengikuti tema OS |

### Aturan Proporsi & Safe Zone

- **Clear space minimum (in-app):** minimal `25%` dari lebar tile di sekitar logo saat tampil berdiri sendiri; bila berdampingan dengan wordmark `DayDone`, jarak horizontal minimal `10px–12px`.
- **Android Adaptive Icon safe zone:** kanvas adaptive icon `108dp × 108dp` memiliki lingkaran aman (*safe circle*) berdiameter `66dp` (radius `30.56%` dari lebar kanvas, setara `156.4px` pada kanvas `512×512`). Monogram `DD` pada `android-icon-foreground.png` dan `android-icon-monochrome.png` diskalakan `0.72×` di pusat `(256, 256)` sehingga jarak sudut terjauhnya adalah `142.6px` — selalu aman dari pemotongan bentuk lingkaran, squircle, maupun teardrop launcher Android.
- **Ukuran minimum yang dianjurkan:**
  - Favicon browser: **`16×16 px`** (SVG vektor) dan **`32×32 px`** (PNG fallback).
  - In-app UI tile (`BrandMark`): **`36×36 px`** (`sm`), **`40×40 px`** (`md`), **`44×44 px`** (`lg`), **`48×48 px`** (`xl`).

## 3. Komponen Bersama & Aksesibilitas

Jangan menduplikasi markup tile `DD` secara manual di halaman baru. Gunakan komponen bersama:

- **Web:** `apps/web/src/components/ui/brand-mark.tsx` (`<BrandMark />`)
  - Dipakai di sidebar desktop, mobile header, mobile drawer (`app-layout.tsx`), halaman login (`login-page.tsx`), dan layar pemuatan (`loading-screen.tsx`).
  - Memakai path vektor kanonis `DAYDONE_MONOGRAM_PATH` yang identik dengan `assets/brand/daydone-logo-master.svg` dan token tema (`bg-logo-bg`, `border-logo-border`, `text-logo-ink`).
  - **Aksesibilitas:** gunakan `decorative` (default `true`, `aria-hidden="true"`) saat logo tampil di sebelah teks `"DayDone"` agar screen reader tidak membaca ganda; gunakan `decorative={false} label="Logo DayDone"` (`role="img"`) saat logo berdiri sendiri seperti pada `LoadingScreen`.
- **Mobile:** `apps/mobile/components/ui/brand-mark.tsx` (`<BrandMark />`)
  - Dipakai di layar login (`apps/mobile/app/(auth)/login.tsx`).
  - Merender `apps/mobile/assets/images/brand-mark-glyph.png` dengan `tintColor: theme.colors.logoInk` di dalam tile bertoken `logoBg` & `logoBorder`, serta menyembunyikan diri dari screen reader saat `decorative={true}`.

## 4. Daftar Lengkap Asset Turunan

| Platform | File | Ukuran | Keterangan |
|---|---|---|---|
| Web | `apps/web/public/favicon.svg` | Vektor (`32×32`) | Favicon SVG utama bebas font sistem |
| Web | `apps/web/public/favicon-32x32.png` | `32×32` | Fallback PNG favicon browser |
| Web | `apps/web/public/apple-touch-icon.png` | `180×180` | Ikon layar utama iOS/Safari (full-bleed, tanpa sudut transparan) |
| Mobile | `apps/mobile/assets/images/icon.png` | `1024×1024` | Ikon aplikasi utama Expo / iOS / Android (full-bleed) |
| Mobile | `apps/mobile/assets/images/android-icon-foreground.png` | `512×512` | Layer foreground adaptive icon Android (safe zone `0.72×`) |
| Mobile | `apps/mobile/assets/images/android-icon-background.png` | `512×512` | Layer background gradien brand adaptive icon Android |
| Mobile | `apps/mobile/assets/images/android-icon-monochrome.png` | `432×432` | Ikon monokrom themed Android 13+ (safe zone `0.72×`) |
| Mobile | `apps/mobile/assets/images/splash-icon.png` | `1024×1024` | Tile logo DayDone untuk `expo-splash-screen` Light & Dark |
| Mobile | `apps/mobile/assets/images/favicon.png` | `48×48` | Favicon Expo web |
| Mobile | `apps/mobile/assets/images/brand-mark-glyph.png` | `192×192` | Glyph monokrom putih untuk komponen `<BrandMark />` in-app |

## 5. Cara Regenerasi Asset dari Master

Seluruh file turunan web dan mobile dihasilkan secara deterministik oleh `scripts/generate-brand-assets.mjs` dengan memanfaatkan `sharp` yang sudah tersedia di workspace (`apps/api/node_modules/sharp`) tanpa menambah dependency baru.

Dari direktori root repo (`DayDone/`):

```bash
node scripts/generate-brand-assets.mjs
```

### Checklist Setelah Mengubah Master Logo

1. Perbarui path/warna pada `assets/brand/daydone-logo-master.svg` (serta varian `daydone-logo-dark.svg` & `daydone-logo-monochrome.svg`).
2. Bila path monogram `d="..."` berubah, selaraskan pula konstanta `DAYDONE_MONOGRAM_PATH` di `apps/web/src/components/ui/brand-mark.tsx`.
3. Jalankan `node scripts/generate-brand-assets.mjs` dari root repo.
4. Verifikasi integritas lintas platform:
   ```bash
   pnpm --filter web exec vitest run src/components/ui/brand-mark.spec.tsx src/theme/brand-assets.spec.ts
   pnpm --filter mobile exec vitest run lib/brand-assets.spec.ts
   ```
5. Jalankan `pnpm lint`, `pnpm build`, dan `pnpm test` sebelum commit.
