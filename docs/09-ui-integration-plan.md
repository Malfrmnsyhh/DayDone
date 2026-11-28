# 09 — Rencana Integrasi Design System FigCraft (`uiux/`) ke Codebase DayDone

> **Dokumen ini adalah blueprint eksekusi resmi** untuk menerapkan Design System DayDone v2.0 (*Soft Pastel Bento · Tactile Pill UI · High-Contrast Ink*) dari `uiux/` ke `apps/web` dan `apps/mobile` tanpa merusak logika bisnis, kontrak API, keamanan, maupun suite pengujian.
>
> **Sumber Kebenaran Visual (READ-ONLY):**
> - Token: `uiux/tokens/daydone-tokens.json` (41 variabel) & `uiux/tokens/theme.css`
> - Ekspor Visual: `uiux/exports/00-design-system.png`, `uiux/exports/03-components.png`, `uiux/exports/01-web-dashboard.png`, `uiux/exports/02-mobile-app.png`
> - Dokumen FigCraft: `uiux/daydone.figcraft` (diinspeksi secara read-only via MCP `figcraft-app`)
>
> **Status:** Disetujui pemilik (28 November 2026) — Siap eksekusi **Track 1 (Fase W1)**.

---

## Kebijakan Non-Negotiable (Zero Regression Guardrails)

Setiap fase pada Track 1 dan Track 2 wajib memenuhi 5 guardrail berikut:

1. **Dilarang merusak logika bisnis & kontrak API:** `apps/api/`, `packages/shared/`, `apps/web/src/api/`, dan `apps/mobile/lib/` (termasuk kontrak endpoint, schema Zod, single-flight refresh, dan error mapping) **tidak diubah**. Penambahan hanya diizinkan untuk file tema/token atau helper tampilan murni (misalnya perhitungan *Weekly Date Pill Strip* atau *streak* di client dari `loggedDates`).
2. **Keamanan & aturan inti tetap utuh:**
   - Access token Web **hanya di memori RAM** (tanpa `localStorage`/`sessionStorage`).
   - Proteksi CSRF (`X-Requested-With: daydone-web`), Web Locks lintas tab, dan single-flight refresh tetap utuh.
   - Tanggal logbook selalu memakai helper kalender lokal (`apps/web/src/lib/date.ts` dan `apps/mobile/lib/date.ts`), tanpa pergeseran offset UTC.
   - Deskripsi logbook dirender sebagai teks murni (`whitespace-pre-wrap` di Web, `<Text selectable>` di Mobile), tanpa `dangerouslySetInnerHTML`.
   - Validasi konfirmasi hapus akun tetap ketat mengetik `"HAPUS"` huruf kapital persis.
3. **Suite test tetap 100% hijau:** `pnpm lint`, `pnpm build`, dan `pnpm test` (seluruh 312+ test monorepo) wajib lulus 100% di akhir setiap fase. Penyesuaian test hanya diizinkan pada selector teks/role/aria jika microcopy diperbarui sesuai desain, tanpa melonggarkan cakupan verifikasi fungsional.
4. **Stabilitas build Android Windows (`apps/mobile`):** Pertahankan `./plugins/with-android-cmake` di `apps/mobile/app.json` (CMake `3.31.6` + Ninja `1.12+`) serta pengecualian `react-native-reanimated` & `react-native-gesture-handler` di `apps/mobile/react-native.config.js`. Utamakan paket **Pure-JS** agar seluruh fase Mobile sebisa mungkin berjalan tanpa perlu *prebuild/rebuild* APK native.
5. **Aksesibilitas WCAG AA & Ergonomi:** Pertahankan rasio kontras ≥ 4.5:1 di atas seluruh kartu pastel & badge semantik (terverifikasi 5.02:1 – 17.74:1 di `00-design-system.png`), navigasi keyboard + focus trap pada Modal & Lightbox di Web, serta touch target ≥ `44×44 px` dan *bottom safe area clearance* ≥ `96px` untuk Floating Dock di Mobile.

---

## 1. Ringkasan Pendekatan & Arsitektur Token Lintas Platform

Eksekusi dilakukan secara berurutan dalam **2 Track (8 fase atomik)**:
- **Track 1 — `apps/web` (Fase W1 → W4):** Prioritas pertama karena `uiux/tokens/theme.css` sudah berformat Tailwind CSS v4, sehingga seluruh komponen, kontras Light/Dark, dan 79+ unit/component test dapat diverifikasi cepat di browser.
- **Track 2 — `apps/mobile` (Fase M1 → M4):** Menyusul setelah Track 1 tuntas, menerjemahkan `uiux/tokens/daydone-tokens.json` dan pola komponen yang sudah teruji ke React Native / Expo dengan nol regresi pada APK Android.

### 1.1 Sinkronisasi Token Web (`uiux/tokens/theme.css` → `apps/web/src/index.css`)

`apps/web` menggunakan **Tailwind CSS v4** (`@tailwindcss/vite` `^4.0.0`) dengan entry point `apps/web/src/index.css`.

- **Pemetaan Variabel Warna (27 token Light & Dark):**
  - **Surfaces & Ink:** `--color-canvas` (`#F8F9FC` / `#0B0F19`), `--color-card` (`#FFFFFF` / `#161B26`), `--color-surface-subtle` (`#F1F3F8` / `#1F2636`), `--color-dock` (`#111827` / `#F8FAFC`), `--color-dock-active` (`#FFFFFF` / `#111827`), `--color-pill-glass` (`rgba(255,255,255,0.75)` / `rgba(15,23,42,0.72)`), `--color-primary` (`#111827` / `#F8FAFC`), `--color-secondary` (`#374151` / `#CBD5E1`), `--color-muted` (`#4B5563` / `#94A3B8`), `--color-inverse` (`#FFFFFF` / `#111827`).
  - **Borders:** `--color-border-subtle` (`#E5E7EB` / `#273043`), `--color-default` (`#D1D5DB` / `#374151`), `--color-strong` (`#111827` / `#F8FAFC`).
  - **Pastel Bento & Brand:** `--color-hero-periwinkle` (`#B8AAFF` / `#3B3178`), `--color-amber` (`#FFC266` / `#5A3B12`), `--color-sky` (`#ADD3FF` / `#18385C`), `--color-lilac` (`#F6B0EA` / `#54214C`), `--color-accent` (`#5B4AD6` / `#8B7CF6`).
  - **Semantik Drive & Sistem:** Success (`#D1FAE5` / `#065F46` / `#047857`, Dark: `#064E3B` / `#6EE7B7` / `#10B981`), Warning (`#FEF3C7` / `#78350F` / `#B45309`, Dark: `#523107` / `#FCD34D` / `#F59E0B`), Danger (`#FEE2E2` / `#991B1B` / `#B91C1C`, Dark: `#5B1418` / `#FCA5A5` / `#EF4444`).
- **Radius & Spacing:**
  - Radius konsentrik: `xs=8px`, `sm=12px`, `md=16px`, `bento=24px`, `hero=28px`, `pill=999px`.
  - Spacing 8pt + 4pt micro: `4/8/12/16/20/24/32/40px`.
- **Detail Teknis Penting Tailwind v4 (Wajib Diterapkan di Fase W1):**
  1. Tambahkan `@custom-variant dark (&:where([data-theme="Dark"], [data-theme="Dark"] *));` di `apps/web/src/index.css` agar utility `dark:*` sinkron dengan atribut `[data-theme="Dark"]`.
  2. Pada `uiux/tokens/theme.css`, `@theme static` dipakai untuk mendaftarkan token, sementara Dark mode meng-override lewat `[data-theme="Dark"]`. Di `apps/web/src/index.css`, kita definisikan nilai Light pada `:root` dan override Dark pada `[data-theme="Dark"]`, lalu daftarkan di `@theme inline` agar utility Tailwind (`bg-canvas`, `text-primary`, `bg-hero-periwinkle`, dll.) **otomatis reaktif** saat atribut `data-theme="Dark"` aktif pada `<html>`.
  3. **Tampilan default tetap Light selama W1–W3** dan tombol toggle tema baru diekspos ke pengguna di **Fase W4** agar tidak ada halaman yang tampil setengah gelap selama proses migrasi bertahap.
  4. Untuk menghindari bentrok dengan skala warna Tailwind bawaan (`amber-50..950`, `sky-50..950`) selama migrasi bertahap W1–W4 dan skala radius bawaan (`rounded-xs`, `rounded-sm`, `rounded-md`), kita gunakan alias semantik bertokoh jelas di `@theme` (mis. `--color-bento-amber`, `--color-bento-sky`, `--color-bento-lilac`, `--color-bento-periwinkle`, `--radius-bento`, `--radius-hero`, `--radius-pill`) sembari tetap mengekspor nama variabel asli dari `theme.css` (`--color-amber`, `--color-sky`, dst.) di `:root` agar 100% sinkron dengan FigCraft.
  5. Tambahkan token font `--font-display: "Poppins", ui-sans-serif, system-ui, sans-serif;` dan `--font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;` serta utility `.tabular-nums` untuk angka tanggal, statistik, dan kuota foto.

### 1.2 Adaptasi Token Mobile (`uiux/tokens/daydone-tokens.json` → `apps/mobile/constants/theme.ts`)

`apps/mobile` memakai `StyleSheet.create` React Native (bukan Tailwind/NativeWind — menjaga build ringan & 0 dependency Babel/Metro tambahan).

- Buat modul tunggal `apps/mobile/constants/theme.ts` yang mengekspor:
  - `palette.light` dan `palette.dark` (seluruh 27 token warna persis dari `daydone-tokens.json`).
  - `radius`: `{ xs: 8, sm: 12, md: 16, bento: 24, hero: 28, pill: 999 }`.
  - `spacing`: `{ s1: 4, s2: 8, s3: 12, s4: 16, s5: 20, s6: 24, s8: 32, s10: 40 }`.
  - `typography`: skala 5 tingkat (`display` 32/38 Poppins-Bold, `h1` 24/30 Poppins-SemiBold, `h2` 18/24 Poppins-SemiBold, `body` 15/23 Inter-Regular, `caption` 12/16 Inter-SemiBold dengan `fontVariant: ['tabular-nums']`).
  - `elevation`: helper shadow minimal (Level 0–3 sesuai `00-design-system.png`) yang kompatibel Android (`elevation`) & iOS (`shadow*`).
- Buat `apps/mobile/lib/theme-context.tsx` (murni UI state, tidak menyentuh kontrak API) yang mendukung mode `system` (default via `useColorScheme()`), `light`, dan `dark` sehingga toggle Terang/Gelap di `app/(tabs)/settings.tsx` langsung bekerja di seluruh layar.
- Pertahankan `apps/mobile/constants/Colors.ts` sebagai re-export tipis dari `theme.ts` agar tidak memecah impor template apa pun.

### 1.3 Keputusan Pemuatan Font (`Poppins` + `Inter`) & Ikonografi

| Aspek | `apps/web` (Track 1) | `apps/mobile` (Track 2) |
|---|---|---|
| **Font Display (`Poppins` 600, 700)** | Google Fonts `<link rel="preconnect">` + stylesheet `display=swap` di `apps/web/index.html` (**0 kB** tambahan pada JS bundle Vite). *(Alternatif self-hosted: `@fontsource/poppins` jika butuh offline penuh.)* | Paket Pure-JS `@expo-google-fonts/poppins` (bobot `600SemiBold`, `700Bold`) dimuat via `useFonts()` dari `expo-font` (yang sudah terpasang) di `apps/mobile/app/_layout.tsx` — **0 rebuild APK**. |
| **Font UI (`Inter` 400, 500, 600, 700)** | Google Fonts `<link>` di `apps/web/index.html` (dengan fallback `system-ui`). | Paket Pure-JS `@expo-google-fonts/inter` (bobot `400Regular`, `500Medium`, `600SemiBold`, `700Bold`) dimuat via `useFonts()` di `apps/mobile/app/_layout.tsx` — **0 rebuild APK**. |
| **Ikonografi** | `lucide-react` (`^0.475.0`) — **sudah terpasang**, 0 paket baru. | **Rekomendasi Utama (Pure-JS, 0 rebuild APK):** `@expo/vector-icons` (`Feather` / `Ionicons`, berbasis `expo-font` yang sudah ada di APK) **atau** mempertahankan `expo-symbols` (sudah terpasang di `package.json`). **Hindari** `lucide-react-native` karena membutuhkan `react-native-svg` (native C++/Java module → wajib rebuild APK Android). |

---

## 2. Audit Gap & Daftar Dependensi Baru

### 2.1 Pemetaan 9 Frame `01 Web Dashboard` → Codebase `apps/web`

| # | Frame FigCraft (`01 Web Dashboard`) | Rute & File Nyata Saat Ini | Gap Visual & Fungsional Utama |
|---|---|---|---|
| **01** | `01 - Login Web Split Screen` | `/login` → `apps/web/src/pages/login-page.tsx`, `apps/web/src/auth/google-login-button.tsx` | Saat ini 1 kolom kartu di tengah (`bg-slate-50`, aksen `indigo-600`). Redesign ke **split-screen 2 panel**: kiri panel Hero Periwinkle (`#B8AAFF`) + tagline + 3 mini bento pastel (Amber, Sky, Lilac); kanan kartu putih + tombol Google dark/tactile pill + callout privasi Emerald `drive.file`. |
| **02** | `02 - Dashboard Utama Belum Diisi` | `/` → `apps/web/src/components/layout/app-layout.tsx`, `apps/web/src/pages/dashboard-page.tsx`, `apps/web/src/components/dashboard/today-card.tsx`, `month-stats-card.tsx` | Saat ini top sticky navbar (`max-w-5xl`). Redesign ke **Fixed Left Sidebar (`256px`)** (brand `DD`, menu nav, mini status Drive di bawah, profil user) + **Top Bar (`54px`)** (sapaan `"Halo, <nama>"`, quick search, CTA `+ Tulis Logbook`). Row 1: **Hero Periwinkle** (`#B8AAFF`) + **Weekly Date Pill Strip** (baru). Row 2: **3 Pastel Bento KPI Cards** (Amber, Sky, Lilac). Row 3: Daftar Logbook. |
| **03** | `03 - Dashboard Utama Tersimpan + Reconnect Banner` | `/` → `apps/web/src/components/drive/drive-banner.tsx`, `today-card.tsx`, `dashboard-page.tsx` | Redesign `DriveBanner` ke soft amber (`#FEF3C7` + ink `#78350F` + solid pill CTA `#B45309`). Redesign `TodayCard` state tersimpan ke soft emerald (`#D1FAE5` + ink `#065F46` + solid pill CTA `#047857`). |
| **04** | `04 - Daftar Logbook & Filter Bulanan` | `/` (section daftar) & rute opsional `/logs` → `apps/web/src/pages/dashboard-page.tsx`, `log-filter-bar.tsx`, `log-card.tsx`, `empty-state.tsx`, `pagination.tsx` | Redesign filter bar horizontal (search pill + rentang tanggal + quick chip bulan berjalan), kartu logbook dengan **date badge pastel** (Amber/Sky/Lilac bergantian sesuai status foto/indeks), counter badge, serta Empty/Error/Skeleton state bergaya Soft Pastel Bento. |
| **05** | `05 - Form Buat Ubah Logbook 2-Kolom` | `/logs/new` & `/logs/:id/edit` → `apps/web/src/pages/log-form-page.tsx` | Saat ini 1 kolom `max-w-3xl`. Redesign ke **layout 2 kolom desktop** (`lg:grid-cols-12`, 7:5): kiri Tanggal + Callout Konflik 409 merah soft (`#FEE2E2` + tombol *"Buka logbook tanggal itu"*) + Textarea `X / 5000`; kanan panel Lampiran Foto (mode edit: `PhotoGallery` + `PhotoUploadDropzone` aktif; mode buat: kartu info alur simpan-lalu-unggah). |
| **06A** | `06A - Detail Logbook & Galeri Foto` | `/logs/:id` → `apps/web/src/pages/log-detail-page.tsx`, `apps/web/src/components/attachments/photo-gallery.tsx`, `photo-upload-dropzone.tsx` | Saat ini 1 kolom bertumpuk. Redesign ke **layout 2 kolom desktop**: kiri Header Tanggal Sky/Periwinkle pill + status Drive + Deskripsi teks murni (`whitespace-pre-wrap`) + tombol pill *Salin Catatan Cepat*; kanan Galeri 3-kolom thumbnail radius `16px` + Dropzone XHR progress bar dengan bar `--color-accent`. |
| **06B** | `06B - Overlay Lightbox Galeri Foto Desktop` | Modal di `apps/web/src/components/attachments/photo-lightbox.tsx` | Saat ini overlay hitam polos. Redesign sesuai 06B: top bar dengan nama file, counter, tombol tutup pill (`X`), panah navigasi kiri/kanan, dan **thumbnail strip bawah** (klik langsung pindah foto) sambil menjaga 100% keyboard navigation (`Escape`, `ArrowLeft`, `ArrowRight`) & focus management. |
| **07A** | `07A - Pengaturan Akun, Google Drive & Danger Zone` | `/settings` → `apps/web/src/pages/settings-page.tsx` | Redesign profil ke **Hero Periwinkle Bento** + kartu **Preferensi Tampilan (Mode Terang / Gelap)** baru + kartu **Integrasi Google Drive** (pill status semantik + tombol dark/amber) + kartu **Zona Berbahaya** dengan border merah (`#B91C1C`) & latar soft `#FEE2E2`. |
| **07B** | `07B - Overlay Modal Konfirmasi Danger Zone HAPUS` | Modal di `apps/web/src/pages/settings-page.tsx` (+ `confirm-modal.tsx` untuk hapus logbook/foto) | Redesign modal radius `28px` (`rounded-hero`), banner hijau soft penjelasan *"File foto asli di Google Drive tetap aman dan tidak dihapus"*, input border merah untuk `"HAPUS"`, tombol pill *Tutup* & *Hapus Permanen* (disabled sampai tepat `"HAPUS"`). |

### 2.2 Pemetaan 10 Frame `02 Mobile App` → Codebase `apps/mobile`

| # | Frame FigCraft (`02 Mobile App`) | Rute & File Nyata Saat Ini | Gap Visual & Fungsional Utama |
|---|---|---|---|
| **01** | `01 - Login & Onboarding Google OAuth` | `/(auth)/login` → `apps/mobile/app/(auth)/login.tsx` | Saat ini header teks biru `#0284C7` polos. Redesign ke **Periwinkle Hero Card (`#B8AAFF`, r=28)** + 2 mini bento (Amber *1 Hari 1 Log*, Sky *Maks. 5 Foto*) + tombol dark pill (`#111827`, h≥48px) *Masuk dengan Google* + box privasi Emerald (`#D1FAE5`). |
| **02** | `02 - Home Hari Ini (Belum Diisi)` | `/(tabs)/index` → `apps/mobile/app/(tabs)/index.tsx`, `apps/mobile/app/(tabs)/_layout.tsx` | Saat ini header teks + 2 kartu putih + tab bar standar. Redesign ke **Personal Header** (Avatar inisial bulat + `"Halo, <nama>"` + tanggal + tombol cari ke tab Logbook), **Hero Periwinkle Card** (`#B8AAFF`, r=28), **Weekly Date Pill Strip** 7 hari, **Asymmetric Bento Grid** (kiri Amber catatan terakhir/hari kosong; kanan Sky ringkasan hari + Lilac Quick Actions Kamera/Galeri/Statistik), dan **Floating Dark Pill Dock** (`#111827`, h=72, r=999). |
| **03** | `03 - Home Tersimpan + Reconnect Banner` | `/(tabs)/index` → `apps/mobile/app/(tabs)/index.tsx`, `apps/mobile/components/drive-banner.tsx` | Redesign `DriveReconnectBanner` ke soft amber (`#FEF3C7` + tombol pill solid `#B45309`). Redesign kartu hari ini tersimpan ke soft emerald (`#D1FAE5`) dengan 2 tombol pill (*Buka Detail* solid `#047857` + *Ubah Catatan* putih). |
| **04** | `04 - Form Buat Ubah Logbook` | `/logs/new` & `/logs/[id]/edit` → `apps/mobile/components/log-form.tsx`, `app/logs/new.tsx`, `app/logs/[id]/edit.tsx` | Redesign header + pill status Drive, kartu tanggal + shortcut pills (Hari Ini/Kemarin) + callout konflik 409 merah soft (`#FEE2E2`), textarea border fokus `--color-accent`, info slot foto, dan sticky bottom CTA dark pill (`#111827`, h≥48px) *Simpan Logbook*. |
| **05** | `05 - Daftar Logbook & Filter Bulan` | `/(tabs)/logs` → `apps/mobile/app/(tabs)/logs.tsx` | Redesign header (`Daftar Logbook` + pill `+ Baru`), search bar pill, chip filter cepat (Semua / Bulan Ini — client-side/query `from`/`to`), kartu daftar bergaya **Pastel Bento** (Amber/Sky/White card + badge jumlah foto & thumbnail), serta Empty State dengan border putus-putus & CTA pill. |
| **06A** | `06A - Detail Logbook` | `/logs/[id]` → `apps/mobile/app/logs/[id]/index.tsx` | Redesign Date Header ke **Sky Pastel Card (`#ADD3FF`, r=24)** + pill status Drive, kartu Deskripsi putih + tombol pill *Salin Catatan* (pakai Clipboard/selectable), grid foto 3-kolom radius `16px` + antrean XHR progress bar ungu (`#5B4AD6`), serta bottom action bar pill (*Hapus* soft danger + *Ubah Logbook* dark pill). |
| **06B** | `06B - Preview Lightbox Foto Fullscreen` | Modal di `apps/mobile/app/logs/[id]/index.tsx` | Redesign modal fullscreen: top bar gelap transparan (tombol `×` bulat, counter `Foto X dari Y`, tombol hapus merah), dot indicator posisi foto, dan kartu nama file + info EXIF terhapus di bawah. |
| **07** | `07 - Statistik Rekap Bulanan Magang` | **Tab baru `/(tabs)/stats`** → `apps/mobile/app/(tabs)/stats.tsx` (didaftarkan di `app/(tabs)/_layout.tsx`) | Saat ini statistik masih menempel di `index.tsx` tanpa kalender visual. Pisahkan menjadi tab ke-4 **Statistik** di Floating Dock: 2 Pastel Bento KPI (Periwinkle `Bulan Ini` + Lilac `Total Logbook`), **Kalender Kehadiran Bulanan** (grid 7 kolom memakai `loggedDates` & `getMissingWeekdays`), dan daftar chip hari kerja kosong yang langsung membuka `/logs/new?date=YYYY-MM-DD`. |
| **08A** | `08A - Pengaturan Akun & Drive` | `/(tabs)/settings` → `apps/mobile/app/(tabs)/settings.tsx` | Redesign kartu Profil ke **Periwinkle Pastel Bento** (`#B8AAFF`, r=24), kartu Google Drive dengan badge semantik + tombol dark/amber pill, kartu **Tampilan Aplikasi (Terang / Gelap)** baru + tombol *Keluar dari Perangkat Ini*, dan kartu Danger Zone border merah. |
| **08B** | `08B - Overlay Modal Danger Zone HAPUS` | Modal di `apps/mobile/app/(tabs)/settings.tsx` | Redesign modal radius `28px`, badge merah soft *Konfirmasi Hapus Akun (US-03)*, callout hijau soft (*File foto asli di Google Drive tetap aman*), input `"HAPUS"` border merah, tombol pill *Tutup* & *Hapus Akun Permanen*. |

### 2.3 Elemen Desain yang Membutuhkan Data / State Tambahan di UI (Tanpa Mengubah API)

| Elemen Desain | Sumber Data / State di Client | Perubahan Backend? |
|---|---|---|
| **Weekly Date Pill Strip** (Web & Mobile) | Hitung 7 hari minggu berjalan (Sen–Min) memakai tanggal lokal + silangkan dengan `loggedDates` dari `useLogStats(month)` (dan `useLogStats(prevMonth)` hanya jika hari Senin minggu ini jatuh di bulan sebelumnya). Klik hari kosong → `/logs/new?date=YYYY-MM-DD`; karena `loggedDates` hanya array string `YYYY-MM-DD` (tanpa `logId`), klik hari terisi → arahkan ke filter tanggal (`from=date&to=date`) atau panggil `GET /logs/by-date/:date` saat diklik. | **Tidak ada** |
| **Badge Streak Magang** (*"Streak X Hari"*) | Hitung di client dari `loggedDates` (jumlah hari kerja/kalender terisi berurutan mundur dari hari ini atau kemarin). Jika `streak === 0`, tampilkan badge *"Mulai Streak Hari Ini"* agar tidak misleading. | **Tidak ada** |
| **KPI Bento ke-3** (pengganti placeholder desain `42 Foto`) | `GET /logs/stats` mengembalikan `{ month, totalThisMonth, totalAllTime, loggedDates }` (belum ada `totalPhotos`). Gunakan metrik nyata: di Web tampilkan **Hari Kerja Belum Diisi** (menjaga kesesuaian penuh `month-stats-card.spec.tsx`); di Mobile tampilkan **Total Logbook (`totalAllTime`)** + **Status Drive**. Dilarang menaruh angka hardcoded dummy. | **Tidak ada** |
| **Form 2-Kolom Web — Panel Foto** | Pada `/logs/:id/edit`, kolom kanan menampilkan `PhotoGallery` + `PhotoUploadDropzone` aktif (karena `logId` sudah tersedia). Pada `/logs/new`, kolom kanan menampilkan kartu panduan alur (*"Simpan catatan terlebih dulu untuk langsung mengunggah hingga 5 foto dokumentasi"* + spesifikasi JPG/PNG/WebP, maks 10 MB, EXIF GPS otomatis dihapus) karena endpoint `POST /logs/:id/attachments` membutuhkan `logId`. | **Tidak ada** |
| **Toggle Tema Terang / Gelap** | State di `ThemeProvider` (`apps/web/src/theme/theme-context.tsx` & `apps/mobile/lib/theme-context.tsx`). Di Web: simpan 1 key non-sensitif `daydone_theme` (`"light" \| "dark"`) di `localStorage` dengan pembungkus `try/catch` (token akses & sesi tetap 100% hanya di memori RAM), default Light selama W1–W3 dan tombol toggle diekspos di W4. Di Mobile: state tema disimpan di memori + default `useColorScheme()` tanpa menambah modul storage native baru. | **Tidak ada** |
| **Tab ke-4 `Statistik` di Mobile** | Tambah file rute Pure-JS `apps/mobile/app/(tabs)/stats.tsx` menggunakan `useLogStats` yang sudah ada di `apps/mobile/lib/logs-api.ts`. Pemilih bulan (`< Nov 2026 >`) cukup mengubah argumen `month` pada `useLogStats(selectedMonth)`. | **Tidak ada** |

### 2.4 Daftar Dependensi Baru yang Diusulkan

| Paket | Target App | Alasan Pemakaian | Tipe & Dampak Rebuild Native APK |
|---|---|---|---|
| *(Tidak ada paket wajib — Google Fonts via `<link>` di `index.html`; `lucide-react` sudah ada)* | `apps/web` | Menjaga ukuran bundle Vite tetap kecil (< 430 kB main chunk) & nol risiko konflik peer-dependency React 19. | **N/A (Web)** |
| `@expo-google-fonts/poppins` | `apps/mobile` | Memuat font Display `Poppins` (`600SemiBold`, `700Bold`) lewat `useFonts()` dari `expo-font` yang sudah terpasang. | **Pure-JS (Asset Font Metro) — TIDAK perlu rebuild APK** |
| `@expo-google-fonts/inter` | `apps/mobile` | Memuat font UI `Inter` (`400Regular`, `500Medium`, `600SemiBold`, `700Bold`) lewat `useFonts()` dari `expo-font`. | **Pure-JS (Asset Font Metro) — TIDAK perlu rebuild APK** |
| `@expo/vector-icons` *(atau tetap pakai `expo-symbols` yang sudah terpasang)* | `apps/mobile` | Menyediakan ikon vektor `Feather` / `Ionicons` lintas Android & iOS secara seragam berbasis `expo-font` (tanpa `react-native-svg`). | **Pure-JS (berbasis `expo-font`) — TIDAK perlu rebuild APK** |

> **Catatan Penting Build Android Windows:** Karena tidak ada satu pun paket native baru (tidak menambah `react-native-svg`, tidak mengubah `reanimated`/`gesture-handler`), **seluruh Track 2 (M1–M4) dapat dijalankan dengan reload Metro saja tanpa `expo prebuild` dan tanpa rebuild APK Android!**

---

## 3. Track 1 — Rencana Fase Atomik `apps/web` (W1 s.d. W4)

### Fase W1 — Fondasi Token, Font, Theme Context & Primitif UI

- **Tujuan:** Memasang seluruh 41 token desain FigCraft (Light & Dark), tipografi `Poppins` + `Inter`, `ThemeProvider`, dan komponen primitif reusable tanpa mengubah struktur routing maupun logika halaman existing.
- **Scope In:**
  - Sinkronisasi `uiux/tokens/theme.css` ke `apps/web/src/index.css` (Light `:root`, Dark `[data-theme="Dark"]`, `@theme` Tailwind v4, `--font-display`, `--font-sans`).
  - Pemuatan font `Poppins` (600, 700) & `Inter` (400, 500, 600, 700) di `apps/web/index.html` + update `<meta name="theme-color" content="#5B4AD6" />`.
  - Buat `apps/web/src/theme/theme-context.tsx` (state Light/Dark dengan persistensi 1 key non-sensitif `daydone_theme` di `localStorage` dalam `try/catch` + sync atribut `data-theme` pada `document.documentElement`; tampilan default tetap Light selama W1–W3 dan tombol toggle baru diekspos di W4; token akses tetap 100% hanya di memori RAM).
  - Buat primitif UI: `apps/web/src/components/ui/button.tsx` (varian `primary`/`dark`, `accent`, `secondary`, `soft-periwinkle`, `danger`, `emerald`, radius pill `999px`, `min-h-[44px]`), `badge.tsx` (status Drive & pill tag), `card.tsx` (varian `white`, `periwinkle`, `amber`, `sky`, `lilac`, `subtle`, radius `24px`/`28px`).
  - Redesign komponen umum ke token baru: `confirm-modal.tsx`, `drive-banner.tsx`, `user-avatar.tsx`, `error-state.tsx`, `loading-skeleton.tsx`, `not-found-state.tsx`.
- **Scope Out:** Belum mengubah layout navbar/sidebar (`AppLayout`) dan belum mengubah struktur halaman (`LoginPage`, `DashboardPage`, `LogFormPage`, `LogDetailPage`, `SettingsPage`).
- **Daftar File Terdampak:**
  - `apps/web/index.html` *(edit)*
  - `apps/web/src/index.css` *(edit)*
  - `apps/web/src/App.tsx` *(edit — bungkus dengan `ThemeProvider`)*
  - `apps/web/src/theme/theme-context.tsx` *(baru)*
  - `apps/web/src/components/ui/button.tsx` *(baru)*
  - `apps/web/src/components/ui/badge.tsx` *(baru)*
  - `apps/web/src/components/ui/card.tsx` *(baru)*
  - `apps/web/src/components/common/confirm-modal.tsx` *(edit)*
  - `apps/web/src/components/drive/drive-banner.tsx` *(edit)*
  - `apps/web/src/components/user-avatar.tsx` *(edit)*
  - `apps/web/src/components/common/error-state.tsx` *(edit)*
  - `apps/web/src/components/common/loading-skeleton.tsx` *(edit)*
  - `apps/web/src/components/common/not-found-state.tsx` *(edit)*
- **Checklist Tugas Atomik:**
  - [ ] Pasang font `Poppins` + `Inter` di `index.html` & daftarkan variabel warna/radius/spacing/font di `index.css`.
  - [ ] Implementasi `ThemeProvider` + unit test ringan untuk toggle atribut `data-theme="Dark"`.
  - [ ] Buat `Button`, `Badge`, dan `Card` primitif dengan kontras WCAG AA (Light & Dark).
  - [ ] Perbarui visual `ConfirmModal` (`rounded-hero` 28px), `DriveBanner` (soft amber `#FEF3C7` / solid `#B45309`), `UserAvatar`, `ErrorState`, `NotFoundState`, dan `LoadingSkeleton`.
  - [ ] Pastikan teks & role pada `drive-banner.spec.tsx` dan `user-avatar.spec.tsx` tetap 100% lulus.
- **Gerbang Verifikasi W1:**
  - `pnpm lint`, `pnpm build`, `pnpm test` lulus 100% (0 error, 0 warning).
  - Cek visual di `http://localhost:5173`: font `Poppins` (heading) & `Inter` (body) termuat di DevTools Network/Computed Styles, kanvas `#F8F9FC`, dan toggle `[data-theme="Dark"]` mengubah warna secara bersih.

---

### Fase W2 — App Shell Fixed Left Sidebar (`256px`) & Halaman Login Split-Screen

- **Tujuan:** Mengubah navigasi Web dari top bar menjadi **Fixed Left Sidebar (`256px`)** responsif (drawer/bottom bar pada viewport mobile `< 1024px`) dan melakukan redesign penuh **LoginPage Split-Screen** sesuai Frame `01`, `02`, `03`.
- **Scope In:**
  - Redesign `AppLayout`: Fixed Left Sidebar `256px` di desktop (`lg:flex`) berisi brand `DD DayDone`, item navigasi (**Hari Ini & Ringkasan** `/`, **Daftar Logbook** `/logs` atau section link, **Pengaturan** `/settings`), mini card status Google Drive di bagian bawah sidebar, profil user (`UserAvatar` + nama/email), dan tombol Keluar; plus responsive mobile top bar + drawer untuk layar `360px–1023px`.
  - Pertahankan skip-link aksesibilitas (*"Lewati ke konten utama"*) dan auto-scroll top saat pindah rute.
  - Redesign `LoginPage` ke **Split-Screen 2 panel** sesuai Frame `01`:
    - Panel kiri: kanvas **Hero Periwinkle (`#B8AAFF`)**, logo `DD` gelap, headline *Poppins Bold*, dan 3 mini bento pastel (Amber *1 Hari 1 Log*, Sky *Google Drive Sepenuhnya*, Lilac *Salin & Audit Mudah*).
    - Panel kanan: kartu putih `rounded-hero`, heading login, `GoogleLoginButton` bergaya dark/tactile pill (tetap mempertahankan ikon SVG Google + `role="alert"` error handling), dan callout privasi Emerald (`drive.file`).
  - Penyesuaian minor `login-page.spec.tsx` hanya jika microcopy heading/tagline diperbarui sesuai Frame `01` (tanpa mengurangi satu pun dari 7 test case fungsional).
- **Scope Out:** Belum mengubah konten dalam `DashboardPage`, `LogFormPage`, `LogDetailPage`, atau `SettingsPage`.
- **Daftar File Terdampak:**
  - `apps/web/src/components/layout/app-layout.tsx` *(edit)*
  - `apps/web/src/pages/login-page.tsx` *(edit)*
  - `apps/web/src/auth/google-login-button.tsx` *(edit)*
  - `apps/web/src/pages/login-page.spec.tsx` *(edit bila ada penyesuaian selector microcopy)*
- **Checklist Tugas Atomik:**
  - [ ] Implementasi `AppLayout` dengan Fixed Left Sidebar `256px` + state aktif gelap (`bg-dock text-inverse rounded-pill`) sesuai komponen `06B`.
  - [ ] Tambahkan navigasi drawer/header responsif untuk layar kecil (`360px–1023px`) dengan keyboard `Escape` support.
  - [ ] Redesign `LoginPage` split-screen + 3 mini bento pastel + `GoogleLoginButton` tactile pill.
  - [ ] Verifikasi seluruh 7 test di `login-page.spec.tsx` lulus tanpa `act(...)` warning.
- **Gerbang Verifikasi W2:**
  - `pnpm lint`, `pnpm build`, `pnpm test` lulus 100%.
  - Cek visual browser pada `1440×900` (desktop split-screen & sidebar 256px) dan `390×844` (mobile web responsif) untuk `/login` dan `/`.

---

### Fase W3 — Dashboard Bento, Weekly Date Pill Strip & Daftar Logbook

- **Tujuan:** Menerapkan desain Soft Pastel Bento penuh pada Dashboard (`02`, `03`) dan Daftar Logbook (`04`), termasuk komponen baru **Weekly Date Pill Strip** dan **3 Pastel Bento KPI Cards**.
- **Scope In:**
  - Tambah helper murni tampilan di `apps/web/src/lib/date.ts` (+ unit test di `date.spec.ts`): `getCurrentWeekDates(today)` (Sen–Min minggu lokal berjalan) dan `calculateLogStreak(loggedDates, today)`.
  - Buat komponen `apps/web/src/components/dashboard/weekly-date-strip.tsx` (+ unit test): 7 kapsul hari (Sen–Min), titik gelap = sudah diisi, tanpa titik = hari kerja kosong, kapsul hitam solid `#111827` = hari terpilih/hari ini, abu disabled = tanggal mendatang; klik hari kosong menavigasi ke `/logs/new?date=YYYY-MM-DD`.
  - Redesign `TodayCard`:
    - Belum diisi → **Hero Periwinkle (`#B8AAFF`, `rounded-hero`)** + pill badge streak/Drive + tombol dark pill *Catat Sekarang →* (`#111827`).
    - Sudah diisi → **Emerald Soft (`#D1FAE5`, `rounded-hero`)** + preview deskripsi & jumlah foto + tombol solid emerald pill *Buka Detail* (`#047857`).
  - Redesign `MonthStatsCard` menjadi **Row 2 — 3 Pastel Bento KPI Cards** (Amber: *Logbook bulan ini*, Sky: *Total logbook*, Lilac: *Hari kerja tanpa logbook* + chip klik tanggal kosong ke `/logs/new?date=...`). Pertahankan teks & `aria-label` yang diuji `month-stats-card.spec.tsx`.
  - Redesign `DashboardPage` (Top Bar sapaan `"Halo, <nama>"`, quick CTA `+ Tulis Logbook`), `LogFilterBar` (search pill + rentang tanggal + tombol reset), `LogCard` (date badge pastel Amber/Sky/Lilac, snippet 2 baris, badge foto & thumbnail `rounded-md` 16px, `aria-label` aksesibel), `EmptyState` (border dashed + CTA dark pill), dan `Pagination`.
  - Tambah rute `/logs` (`LogsListPage` yang berbagi komponen `LogFilterBar`, `LogCard`, dan `Pagination` tanpa duplikasi logika) agar menu Sidebar **Daftar Logbook** memiliki halaman fokus sesuai Frame `04`, sementara `/` (`DashboardPage`) tetap lengkap dengan daftar + filter demi menjaga 100% kompatibilitas test existing.
- **Scope Out:** Belum mengubah `LogFormPage`, `LogDetailPage`, `PhotoGallery`, `PhotoLightbox`, `PhotoUploadDropzone`, dan `SettingsPage`.
- **Daftar File Terdampak:**
  - `apps/web/src/lib/date.ts` & `apps/web/src/lib/date.spec.ts` *(edit — tambah helper week & streak)*
  - `apps/web/src/components/dashboard/weekly-date-strip.tsx` & `weekly-date-strip.spec.tsx` *(baru)*
  - `apps/web/src/components/dashboard/today-card.tsx` *(edit)*
  - `apps/web/src/components/dashboard/month-stats-card.tsx` *(edit)*
  - `apps/web/src/components/dashboard/log-filter-bar.tsx` *(edit)*
  - `apps/web/src/components/dashboard/log-card.tsx` *(edit)*
  - `apps/web/src/components/dashboard/empty-state.tsx` *(edit)*
  - `apps/web/src/components/dashboard/pagination.tsx` *(edit)*
  - `apps/web/src/pages/dashboard-page.tsx` *(edit)*
  - `apps/web/src/pages/logs-list-page.tsx` & `apps/web/src/App.tsx` *(opsional jika rute `/logs` disetujui)*
- **Checklist Tugas Atomik:**
  - [ ] Tambahkan `getCurrentWeekDates` & `calculateLogStreak` + unit test tanggal batas (termasuk minggu lintas bulan).
  - [ ] Implementasi `WeeklyDateStrip` dengan state visual lengkap & aksesibilitas keyboard.
  - [ ] Redesign `TodayCard` (Periwinkle vs Emerald) dan `MonthStatsCard` (3 Bento Pastel KPI).
  - [ ] Redesign `DashboardPage`, `LogFilterBar`, `LogCard`, `EmptyState`, dan `Pagination` tanpa merusak URL search params (`useSearchParams`) maupun reset `page=1`.
  - [ ] Verifikasi `dashboard-page.spec.tsx` dan `month-stats-card.spec.tsx` 100% hijau.
- **Gerbang Verifikasi W3:**
  - `pnpm lint`, `pnpm build`, `pnpm test` lulus 100%.
  - Cek visual browser: Dashboard state belum diisi (`02`), state sudah diisi + Drive banner (`03`), filter pencarian & tombol Back dari detail, serta empty state (`04`).

---

### Fase W4 — Form 2-Kolom, Detail + Lightbox Desktop & Pengaturan/Danger Zone

- **Tujuan:** Menuntaskan redesign seluruh layar aliran inti Web (`05`, `06A`, `06B`, `07A`, `07B`), termasuk toggle tema Light/Dark di Pengaturan.
- **Scope In:**
  - Redesign `LogFormPage` (`05`): layout 2 kolom desktop (`lg:grid-cols-12`), input tanggal (`max = today`, tidak di-disable saat edit), callout merah soft 409 `LOG_DATE_CONFLICT` + tombol pill *"Buka logbook tanggal itu"*, textarea dengan ring fokus `--color-accent` & counter `X / 5000`, kolom kanan menampilkan panel foto (`PhotoGallery` + `PhotoUploadDropzone` pada mode edit; info card alur simpan-lalu-unggah pada mode buat), proteksi `useBlocker` + `beforeunload` tetap 100% utuh.
  - Redesign `LogDetailPage` (`06A`): layout 2 kolom desktop — kiri Header Tanggal pastel Sky/Periwinkle + badge status Drive + Deskripsi teks murni (`whitespace-pre-wrap`) + tombol pill *Salin Catatan Cepat* + aksi *Ubah* / *Hapus*; kanan `PhotoGallery` + `PhotoUploadDropzone` (dropzone dashed tactile + progress bar XHR `--color-accent` `#5B4AD6`).
  - Redesign `PhotoLightbox` (`06B`): top bar dengan nama file, counter, tombol `X` bulat, panah kiri/kanan, dan **thumbnail strip navigasi bawah** sambil mempertahankan `Escape`/`ArrowLeft`/`ArrowRight` + klik backdrop + focus management.
  - Redesign `SettingsPage` (`07A` & `07B`):
    - Kartu Profil **Hero Periwinkle Bento** (`#B8AAFF`, `rounded-bento`).
    - Kartu baru **Preferensi Tampilan** (segmented pill toggle *Mode Terang* / *Mode Gelap* terhubung ke `ThemeContext`).
    - Kartu **Integrasi Google Drive** dengan badge semantik & tombol dark/amber pill.
    - Kartu **Zona Berbahaya** + Modal Konfirmasi Danger Zone `rounded-hero` (`28px`) dengan callout hijau privasi Drive & validasi ketat `"HAPUS"` + `Escape` close.
- **Scope Out:** Tidak mengubah `apps/web/src/api/*`, tidak mengubah logika XHR upload atau fail-safe signed URL refetch.
- **Daftar File Terdampak:**
  - `apps/web/src/pages/log-form-page.tsx` *(edit)*
  - `apps/web/src/pages/log-detail-page.tsx` *(edit)*
  - `apps/web/src/components/attachments/photo-gallery.tsx` *(edit)*
  - `apps/web/src/components/attachments/photo-lightbox.tsx` *(edit)*
  - `apps/web/src/components/attachments/photo-upload-dropzone.tsx` *(edit)*
  - `apps/web/src/pages/settings-page.tsx` *(edit)*
  - `apps/web/src/pages/log-form-page.spec.tsx`, `log-detail-page.spec.tsx`, `settings-page.spec.tsx`, `photo-gallery.spec.tsx`, `photo-upload-dropzone.spec.tsx` *(edit hanya jika ada penyesuaian selector microcopy)*
- **Checklist Tugas Atomik:**
  - [ ] Redesign `LogFormPage` 2-kolom dengan seluruh guard (`useBlocker`, `beforeunload`, konflik 409 di mode buat & ubah).
  - [ ] Redesign `LogDetailPage`, `PhotoGallery`, `PhotoUploadDropzone` (progress bar XHR), dan `PhotoLightbox` (thumbnail strip + keyboard nav).
  - [ ] Redesign `SettingsPage` + toggle Light/Dark + Modal Danger Zone `"HAPUS"` (`07B`).
  - [ ] Audit kontras WCAG AA Light & Dark serta navigasi keyboard penuh di seluruh halaman Web.
- **Gerbang Verifikasi W4 (Penutup Track 1):**
  - `pnpm lint`, `pnpm build` (pastikan tidak ada warning chunk > 500 kB), dan `pnpm test` lulus 100%.
  - Uji manual lengkap di browser (Light & Dark mode, desktop `1440px` & mobile `390px`): Login → Dashboard → Buat/Ubah (termasuk 409) → Detail + Upload XHR + Lightbox → Pengaturan + Toggle Tema + Modal `"HAPUS"`.

---

## 4. Track 2 — Rencana Fase Atomik `apps/mobile` (M1 s.d. M4)

> **Catatan Track 2:** Dimulai setelah Track 1 (`apps/web`) tuntas dan diverifikasi. Seluruh file di `apps/mobile/lib/` yang mengatur kontrak API, autentikasi (`api-client.ts`, `auth-store.ts`, `google-signin.ts`, `logs-api.ts`, `attachments-api.ts`, `users-api.ts`, `drive-status.ts`, `image-picker.ts`) **tetap tidak diubah**.

### Fase M1 — Fondasi Token Tema, Font `Poppins`/`Inter`, Ikon & Primitif UI

- **Tujuan:** Menyiapkan sistem tema Light/Dark terpusat dari `uiux/tokens/daydone-tokens.json`, memuat font `Poppins` + `Inter`, memasang ikon vektor Pure-JS, dan membuat primitif komponen reusable mobile.
- **Status Rebuild APK Android:** **TIDAK (Pure-JS / Metro reload saja)** — menggunakan `expo-font` (sudah terpasang) + `@expo-google-fonts/poppins`, `@expo-google-fonts/inter`, dan `@expo/vector-icons` (berbasis `expo-font`, tanpa `react-native-svg`).
- **Scope In:**
  - Pasang `@expo-google-fonts/poppins`, `@expo-google-fonts/inter`, dan `@expo/vector-icons` di `apps/mobile/package.json`.
  - Buat `apps/mobile/constants/theme.ts` (27 token warna Light & Dark, 6 radius, 8 spacing, 5 skala tipografi, 4 level elevasi).
  - Buat `apps/mobile/lib/theme-context.tsx` (`ThemeProvider`, `useTheme()` dengan mode `system`/`light`/`dark`) + unit test `apps/mobile/lib/theme-context.spec.ts` (atau unit test helper resolusi tema).
  - Muat `Poppins_600SemiBold`, `Poppins_700Bold`, `Inter_400Regular`, `Inter_500Medium`, `Inter_600SemiBold`, `Inter_700Bold` via `useFonts()` di `apps/mobile/app/_layout.tsx` (pertahankan `SplashScreen.preventAutoHideAsync()`).
  - Buat komponen primitif di `apps/mobile/components/ui/`:
    - `bento-card.tsx` (varian `white`, `periwinkle`, `amber`, `sky`, `lilac`, `emerald`, `warning`, `danger`, radius `24`/`28`)
    - `pill-button.tsx` (varian `dark`, `accent`, `secondary`, `emerald`, `danger`, `minHeight: 44`, radius `999`)
    - `drive-badge.tsx` (pill status semantik Drive)
    - `weekly-date-strip.tsx` (7 kapsul hari Sen–Min untuk Home, touch target ≥ `44×44 px`)
- **Scope Out:** Belum meredesign layar tab, belum mengubah tab bar.
- **Daftar File Terdampak:**
  - `apps/mobile/package.json` & `pnpm-lock.yaml` *(edit — 3 paket Pure-JS)*
  - `apps/mobile/constants/theme.ts` *(baru)*
  - `apps/mobile/constants/Colors.ts` *(edit — arahkan ke `theme.ts`)*
  - `apps/mobile/lib/theme-context.tsx` *(baru)*
  - `apps/mobile/app/_layout.tsx` *(edit — muat font Poppins/Inter & bungkus `ThemeProvider`)*
  - `apps/mobile/components/ui/bento-card.tsx` *(baru)*
  - `apps/mobile/components/ui/pill-button.tsx` *(baru)*
  - `apps/mobile/components/ui/drive-badge.tsx` *(baru)*
  - `apps/mobile/components/ui/weekly-date-strip.tsx` *(baru)*
  - `apps/mobile/lib/date.ts` & `apps/mobile/lib/date.spec.ts` *(edit — tambah `getCurrentWeekDates` & `calculateLogStreak`)*
- **Gerbang Verifikasi M1:**
  - `pnpm lint`, `pnpm build`, `pnpm test` lulus 100%.
  - Cek di HP Android fisik (Metro reload tanpa rebuild APK): font `Poppins` & `Inter` termuat tanpa crash splash screen.

---

### Fase M2 — Floating Dark Pill Dock (`#111827`), Header Personal & Login Mobile

- **Tujuan:** Mengganti tab bar default dengan **Floating Dark Pill Dock** (`#111827`, tinggi `72px`, radius `999px`, kapsul putih aktif `#FFFFFF`, 4 tab: *Hari Ini*, *Logbook*, *Statistik*, *Akun*) dan melakukan redesign penuh layar **Login & Onboarding** (`01`).
- **Status Rebuild APK Android:** **TIDAK (Pure-JS)**.
- **Scope In:**
  - Buat komponen custom tab bar `apps/mobile/components/navigation/floating-dock.tsx` yang di-pass ke prop `tabBar` pada `<Tabs>` di `apps/mobile/app/(tabs)/_layout.tsx`:
    - Posisi melayang (`position: 'absolute'`, `left: 16`, `right: 16`, `bottom: Math.max(insets.bottom, 12)`), tinggi `72px`, radius `999px`, latar `theme.dock` (`#111827` Light / `#F8FAFC` Dark).
    - Tab aktif berbentuk kapsul `theme.dockActive` (`#FFFFFF`) dengan ikon + label kontras tinggi; tab non-aktif ikon kontras 12.1:1 (`#CBD5E1`).
    - Touch target tiap tab ≥ `48×52 px` + `accessibilityRole="tab"` & `accessibilityState={{ selected }}`.
  - Daftarkan tab ke-4 `stats` (`apps/mobile/app/(tabs)/stats.tsx` — awalnya placeholder siap diisi penuh di M3).
  - Buat `apps/mobile/components/ui/personal-header.tsx` (Avatar inisial bulat, `"Halo, <nama>"`, tanggal hari ini, dan tombol ikon cari menuju tab Logbook).
  - Redesign `apps/mobile/app/(auth)/login.tsx` sesuai Frame `01`: Periwinkle Hero Card (`#B8AAFF`, r=28) + 2 mini bento (Amber *1 Hari 1 Log*, Sky *Maks. 5 Foto*) + tombol dark pill *Masuk dengan Google* + box privasi Emerald (`drive.file`).
- **Scope Out:** Belum meredesign konten lengkap layar `index.tsx`, `logs.tsx`, `stats.tsx`, `log-form.tsx`, `logs/[id]`, dan `settings.tsx`.
- **Daftar File Terdampak:**
  - `apps/mobile/components/navigation/floating-dock.tsx` *(baru)*
  - `apps/mobile/components/ui/personal-header.tsx` *(baru)*
  - `apps/mobile/app/(tabs)/_layout.tsx` *(edit)*
  - `apps/mobile/app/(tabs)/stats.tsx` *(baru — scaffold rute tab ke-4)*
  - `apps/mobile/app/(auth)/login.tsx` *(edit)*
- **Gerbang Verifikasi M2:**
  - `pnpm lint`, `pnpm build`, `pnpm test` lulus 100%.
  - Cek di Samsung Galaxy A33 5G: Login Google native tetap berhasil, Floating Dock tidak bertabrakan dengan gesture bar / navigation bar Android, dan perpindahan 4 tab mulus.

---

### Fase M3 — Home Asymmetric Bento, Daftar Logbook & Layar Statistik Bulanan

- **Tujuan:** Menerapkan desain Soft Pastel Bento pada 3 tab utama harian: **Home** (`02`, `03`), **Daftar Logbook** (`05`), dan **Statistik Rekap Bulanan** (`07`), seluruhnya dengan *bottom scroll clearance* ≥ `104px` agar konten terbawah tidak tertutup Floating Dock.
- **Status Rebuild APK Android:** **TIDAK (Pure-JS)**.
- **Scope In:**
  - Redesign `apps/mobile/app/(tabs)/index.tsx` (`02` & `03`):
    - `PersonalHeader` + `DriveReconnectBanner` (saat belum/perlu rekoneksi).
    - **Hero Today Card**: Periwinkle (`#B8AAFF`, r=28) saat belum diisi dengan CTA dark pill *Catat Sekarang →*; Emerald Soft (`#D1FAE5`, r=28) saat sudah tersimpan dengan tombol *Buka Detail* (`#047857`) & *Ubah Catatan*.
    - **WeeklyDateStrip** (7 kapsul hari berjalan dengan data nyata `useLogStats`).
    - **Asymmetric Bento Grid** (2 kolom):
      - Kiri: Kartu **Amber (`#FFC266`)** menampilkan hari kerja kosong terdekat (langsung tap ke `/logs/new?date=...`) atau ringkasan catatan terbaru.
      - Kanan bertumpuk: Kartu **Sky (`#ADD3FF`)** progres bulan ini (`X logbook · Drive OK`) + Kartu **Lilac (`#F6B0EA`)** pintasan cepat (Tulis Baru, Daftar, Statistik).
    - `contentContainerStyle.paddingBottom` ≥ `104 + insets.bottom`.
  - Redesign `apps/mobile/app/(tabs)/logs.tsx` (`05`):
    - Header `Daftar Logbook` + pill `+ Baru`, search bar pill (debounce 300ms tetap utuh), chip filter cepat (*Semua*, *Bulan Ini* → `from`/`to` bulan berjalan), kartu logbook **Pastel Bento** (aksen Amber/Sky/Putih + badge jumlah foto & thumbnail), Empty State dashed card, serta `paddingBottom` aman di atas Dock.
  - Implementasi penuh `apps/mobile/app/(tabs)/stats.tsx` (`07`):
    - Pemilih bulan (`← November 2026 →`, dibatasi maksimal bulan berjalan) terhubung ke `useLogStats(selectedMonth)`.
    - 2 Pastel Bento KPI: Periwinkle (*Logbook Bulan Ini* + streak) dan Lilac (*Total Semua Waktu*).
    - **Kalender Kehadiran Bulanan** (grid 7 kolom Sen–Min): biru (`#ADD3FF`) = terisi, kuning (`#FEF3C7`) = hari kerja kosong, hitam (`#111827`) = hari ini, abu = tanggal mendatang/akhir pekan.
    - Daftar chip *"Hari Kerja Belum Diisi — Isi Susulan"* langsung menavigasi ke `/logs/new?date=YYYY-MM-DD`.
- **Scope Out:** Belum meredesign `log-form.tsx`, `logs/[id]/index.tsx`, `drive-banner.tsx`, dan `settings.tsx`.
- **Daftar File Terdampak:**
  - `apps/mobile/app/(tabs)/index.tsx` *(edit)*
  - `apps/mobile/app/(tabs)/logs.tsx` *(edit)*
  - `apps/mobile/app/(tabs)/stats.tsx` *(edit — implementasi penuh)*
  - `apps/mobile/components/stats/month-calendar-grid.tsx` *(baru — grid kalender bulanan reusable)*
- **Gerbang Verifikasi M3:**
  - `pnpm lint`, `pnpm build`, `pnpm test` lulus 100%.
  - Cek di HP Android fisik: pull-to-refresh, infinite scroll, klik chip hari kosong ke form `/logs/new?date=...`, dan cek konten paling bawah di ketiga tab tidak terpotong Floating Dock.

---

### Fase M4 — Form Logbook, Detail + Galeri/Upload/Lightbox & Pengaturan/Danger Zone

- **Tujuan:** Menuntaskan redesign seluruh layar aliran tersisa di Mobile (`04`, `06A`, `06B`, `08A`, `08B`) dan mengaktifkan toggle tema Terang/Gelap di Pengaturan.
- **Status Rebuild APK Android:** **TIDAK (Pure-JS)**.
- **Scope In:**
  - Redesign `apps/mobile/components/drive-banner.tsx`: soft amber `#FEF3C7` + ink `#78350F` + tombol pill solid `#B45309` (state `NOT_CONNECTED` memakai soft sky/blue).
  - Redesign `apps/mobile/components/log-form.tsx` (`04`): kartu tanggal pastel-accented + shortcut pills *Hari Ini* / *Kemarin* + stepper `←`/`→`, callout konflik 409 merah soft (`#FEE2E2`) + tombol pill *"Buka logbook tanggal itu →"*, textarea fokus `--color-accent` + counter `X / 5000`, sticky bottom CTA dark pill *Simpan Logbook* (menjaga `usePreventRemove` unsaved changes guard & proteksi double-submit).
  - Redesign `apps/mobile/app/logs/[id]/index.tsx` (`06A` & `06B`):
    - Header tanggal **Sky Pastel Card (`#ADD3FF`, r=24)** + pill status Drive.
    - Kartu deskripsi putih (`<Text selectable>`) — **jangan** install `expo-clipboard` (0 modul native baru).
    - Grid foto dokumentasi 3-kolom (`radius: 16`), tombol Kamera & Galeri bergaya Lilac/Dark pill (`minHeight: 44`), antrean upload XHR progress bar ungu (`#5B4AD6`), serta bottom action bar (*Hapus* soft danger + *Ubah Logbook* dark pill).
    - Redesign Modal Lightbox fullscreen (`06B`) dengan top bar gelap (close `×`, counter `Foto X dari Y`, hapus foto merah), dot indicator, dan kartu nama file bawah.
  - Redesign `apps/mobile/app/(tabs)/settings.tsx` (`08A` & `08B`):
    - Kartu Profil **Hero Periwinkle Bento** (`#B8AAFF`, r=24).
    - Kartu **Google Drive/DayDone** dengan badge semantik + tombol dark/amber pill *Hubungkan Ulang*.
    - Kartu baru **Tampilan Aplikasi** (segmented pill *Terang* / *Gelap* / *Sistem* terhubung ke `useTheme()`) + tombol *Keluar dari Perangkat Ini*.
    - Kartu **Zona Berbahaya** + Modal Danger Zone (`08B`, r=28) dengan callout hijau privasi Drive & validasi ketat `"HAPUS"`.
  - Perbarui header stack di `apps/mobile/app/_layout.tsx` agar warna header (`logs/new`, `logs/[id]`, `logs/[id]/edit`) mengikuti `useTheme()` (Light/Dark).
- **Scope Out:** Tidak mengubah `apps/mobile/lib/*` (API client, upload XHR, Google Sign-In, image picker) dan tidak menyentuh konfigurasi EAS Build (M8-7/M9).
- **Daftar File Terdampak:**
  - `apps/mobile/components/drive-banner.tsx` *(edit)*
  - `apps/mobile/components/log-form.tsx` *(edit)*
  - `apps/mobile/app/logs/[id]/index.tsx` *(edit)*
  - `apps/mobile/app/(tabs)/settings.tsx` *(edit)*
  - `apps/mobile/app/_layout.tsx` *(edit — header stack mengikuti tema Light/Dark)*
- **Gerbang Verifikasi M4 (Penutup Track 2):**
  - `pnpm lint`, `pnpm build`, `pnpm test` lulus 100%.
  - Uji manual menyeluruh di **Samsung Galaxy A33 5G** (Mode Terang & Gelap):
    - Login → Home (belum diisi & sudah diisi) → Buat Logbook ≤ 30 detik → Konflik 409 → Detail + Kamera/Galeri Upload XHR + Lightbox + Hapus Foto → Tab Daftar + Pencarian → Tab Statistik + Kalender → Tab Akun + Toggle Tema + Rekoneksi Drive + Modal `"HAPUS"` (batal sebelum eksekusi agar akun penguji aman).

---

## 5. Risiko Regresi & Mitigasinya

| # | Risiko Teknis | Dampak | Strategi Mitigasi |
|---|---|---|---|
| **1** | **Test selector Web patah karena perubahan microcopy atau struktur DOM** (terutama di `login-page.spec.tsx`, `settings-page.spec.tsx`, `dashboard-page.spec.tsx`, `month-stats-card.spec.tsx`, `drive-banner.spec.tsx`, `log-form-page.spec.tsx`, `log-detail-page.spec.tsx`) | Suite test Web (79 tests) gagal saat CI/verifikasi fase. | Audit daftar selector sebelum menyentuh tiap halaman. Pertahankan `aria-label`, `role`, label form, dan heading kunci yang diuji; bila microcopy harus diubah mengikuti desain FigCraft, perbarui hanya selector teksnya pada fase yang sama **tanpa** mengurangi assertion fungsional. |
| **2** | **Bentrok CSS Variables Tailwind v4 (`@theme static` vs `[data-theme="Dark"]` & skala warna/radius bawaan)** | Dark mode tidak reaktif pada utility Tailwind, atau kelas lama (`bg-amber-50`, `rounded-sm`, `rounded-md`) berubah bentuk tak terduga di halaman yang belum dimigrasi. | Pisahkan definisi nilai di `:root` & `[data-theme="Dark"]`, hubungkan dengan `@theme inline` di Tailwind v4, dan gunakan nama alias spesifik (`--color-bento-amber`, `--color-bento-sky`, `--radius-bento`, `--radius-hero`, `--radius-pill`) agar tidak menimpa skala bawaan Tailwind di komponen yang belum tersentuh pada fase W1–W3. |
| **3** | **Konten Mobile tertutup Floating Dark Pill Dock atau bentrok dengan Android Gesture/Navigation Bar** | Tombol aksi paling bawah atau item daftar terakhir tidak bisa diketuk di HP Android (khususnya Samsung One UI dengan 3-button nav bar maupun gesture pill). | Gunakan `useSafeAreaInsets()` pada `FloatingDock` (`bottom: Math.max(insets.bottom, 12)`), terapkan `paddingBottom: 104 + insets.bottom` pada seluruh `ScrollView` / `FlatList` di tab screen, dan uji langsung di Samsung Galaxy A33 5G. |
| **4** | **Kerusakan Build Native Android Windows (`MAX_PATH` 260 karakter)** | Menambahkan library native C++/Java baru (seperti `react-native-svg` atau mengaktifkan ulang `reanimated`) dapat memicu ulang error Ninja/CMake dan memaksa rebuild APK panjang. | Nol paket native baru di seluruh Track 2: pakai `@expo-google-fonts/*` + `@expo/vector-icons` (100% Pure-JS di atas `expo-font` yang sudah ter-compile), dan jangan sentuh `apps/mobile/plugins/with-android-cmake.js` maupun `apps/mobile/react-native.config.js`. |
| **5** | **Pembengkakan bundle Vite Web & kepatuhan larangan `localStorage`** | Menambahkan font self-hosted besar dapat memicu peringatan chunk > 500 kB; menyimpan tema di `localStorage` berpotensi bertentangan dengan aturan ketat tanpa `localStorage` di `apps/web`. | Muat `Poppins` & `Inter` via Google Fonts `<link>` + `preconnect` + `display=swap` (0 kB tambahan di bundle JS), cek output `vite build` di akhir setiap fase Web, dan simpan preferensi tema Web di memori sesi (mengikuti `prefers-color-scheme`) kecuali pemilik secara eksplisit menyetujui penyimpanan tema non-auth. |

---

## 6. Keputusan Teknis yang Disetujui & Koreksi Audit (28 November 2026)

Seluruh keputusan berikut telah **DISETUJUI** pemilik dan mengikat selama eksekusi W1–M4:

1. **Rute Sidebar *"Daftar Logbook"* di Web (W2–W3):** Pertahankan `/` (`DashboardPage`) lengkap dengan daftar + filter, sekaligus tambah rute `/logs` yang berbagi komponen (`LogFilterBar`, `LogCard`, `Pagination`) tanpa duplikasi logika.
2. **Ikonografi Mobile (M1):** Gunakan `@expo/vector-icons` (Pure-JS, 0 rebuild APK) — cek dulu `apps/mobile/package.json` sebelum instalasi agar tidak duplikat.
3. **Preferensi Tema Light/Dark di Web (W1 & W4):** Simpan 1 key non-sensitif `daydone_theme` (`"light" | "dark"`) di `localStorage` dengan pembungkus `try/catch` (token akses & sesi tetap 100% hanya di memori RAM). Wajib menambahkan `@custom-variant dark (&:where([data-theme="Dark"], [data-theme="Dark"] *));` di `apps/web/src/index.css`; tampilan default tetap Light selama W1–W3 dan tombol toggle tema baru diekspos ke pengguna di **Fase W4**.
4. **Tab ke-4 *Statistik* di Mobile (M2–M3):** Pisahkan statistik & kalender kehadiran bulanan ke tab ke-4 `app/(tabs)/stats.tsx` agar persis 4 tab seperti *Floating Dark Pill Dock*.
5. **Klik Tanggal Terisi di `WeeklyDateStrip` (W3 & M3):** Karena `loggedDates` dari `/logs/stats` hanya berupa array string `YYYY-MM-DD` tanpa `logId`, klik tanggal terisi mengarahkan ke filter tanggal (`from=date&to=date`) atau memanggil `GET /logs/by-date/:date` saat diklik.
6. **0 Modul Native Baru di Mobile (M1–M4):** Jangan memasang `expo-clipboard` di M4 (cukup gunakan `<Text selectable>`), dan simpan state tema mobile di memori + default `useColorScheme()` tanpa modul storage native baru.
7. **Urutan Commit:** Commit dokumen rencana `docs/09-ui-integration-plan.md` terlebih dahulu sebagai commit terpisah sebelum commit kode Fase W1.
