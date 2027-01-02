# Progress

> Diperbarui oleh agent atau pemilik setiap selesai task. Kode di repo adalah sumber kebenaran; bila berbeda dengan catatan ini, perbaiki catatan ini.

**Terakhir diperbarui:** 8 Desember 2026 (**Track T Fase T3 (Tag Kustom, Ruang Koleksi & Auto-Tagging di `apps/mobile`) SELESAI di sisi kode**, menunggu uji HP fisik; Fase T2 web **sudah diverifikasi visual oleh pemilik**. Sebelumnya, 7 Desember 2026: Track T Fase T2 web selesai; Fase T1 backend selesai dan migrasi `add_tags` + `seed:dummy` **sudah diterapkan pemilik**. Sebelumnya: **Export Rekap Logbook Bulanan (PDF & DOCX): Fase E1 backend + E2 web + E3 mobile SELESAI di sisi kode**; E3 menunggu rebuild APK & uji HP fisik. **Integrasi Design System FigCraft Track 2 Mobile SELESAI — M1 s.d. M4** + **3 utang teknis deploy M9 beres & terverifikasi di image Docker nyata** + **Track 2 Mobile & M8-7 terverifikasi langsung di perangkat Android fisik**. Riwayat sebelumnya: Track 1 Web selesai 100% — W1 s.d. W6: `SettingsPage` Frame `07A`/`07B` + Danger Zone `"HAPUS"`, `ThemeProvider` 3-mode `Light`/`Dark`/`System` + anti-FOUC + sync lintas tab, pembersihan `LoadingScreen` hingga **0 sisa warna hardcoded** di seluruh `apps/web/src`, optimasi chunk `form-vendor` menurunkan main chunk ke `373,42 kB`; seluruh monorepo lint/build/340 test lolos 100%)

## Status per milestone

| Milestone | Status |
|---|---|
| M0 Fondasi monorepo | Selesai |
| M1 CRUD logbook di memori | Selesai |
| M2 Konfigurasi dan database | Selesai |
| M3 Logbook di database | Selesai |
| M4 Autentikasi Google + sesi | Selesai |
| M5 Google Drive dan lampiran | Selesai |
| M6 Pengerasan backend | Selesai sebagian — M6-1 s.d. M6-5 selesai, M6-6 ditunda ke M9 |
| M7 Paket shared dan web dashboard | Selesai — Fase A, B, C selesai (M7-11 deploy Vercel ditunda ke M9) |
| M8 Aplikasi mobile | Logic-First MVP selesai (M8-1 s.d. M8-7 selesai & seluruhnya terverifikasi di HP Android fisik; EAS Build menyusul) |
| Integrasi UI/UX FigCraft (`docs/09-ui-integration-plan.md`) | **Selesai — Track 1 Web (W1–W6) & Track 2 Mobile (M1–M4)**. Web & mobile memakai token yang sama, Light/Dark/System aktif di kedua platform. Track 2 Mobile **terverifikasi langsung di perangkat Android fisik** (6 Desember 2026) |
| Export Rekap Logbook Bulanan (PDF & DOCX) | **Fase E1 (`packages/shared` + `apps/api`), E2 (`apps/web`), dan E3 (`apps/mobile`) selesai di sisi kode** — `GET /logs/export` + kartu "Ekspor Rekap Bulanan" di dashboard web & tab Statistik mobile. **E3 butuh rebuild APK (modul native baru) dan uji HP fisik** |
| Track T — Custom Tags & Auto-Tagging | **Fase T1 (`packages/shared` + `apps/api`) dan T2 (`apps/web`) selesai** — `TagsModule`, auto-tag di `POST/PATCH /logs`, filter `?tagId=`, seeder `seed:dummy`; web: halaman `/tags` & `/tags/:id`, `TagPicker` di form logbook, filter tag di dashboard. Migrasi `add_tags` + `seed:dummy` sudah diterapkan pemilik di Supabase. **T3 (mobile) selesai di sisi kode** (8 Des 2026): halaman `/tags` & `/tags/[id]`, `TagPicker` di form, filter tag di tab Logbook; Pure-JS, tanpa rebuild APK. Menunggu uji HP fisik |
| M9 Rilis & Deploy produksi | Belum dimulai — 3 utang teknis prasyarat (CMD Dockerfile, cookie lintas situs, Swagger produksi) sudah beres |

## Detail

### M0

- [x] M0-1 Monorepo pnpm (`pnpm-workspace.yaml`, `apps/`, `packages/`, `.gitignore`)
- [x] M0-2 NestJS di `apps/api` (ESM + Vitest, terlihat dari `vitest.config.ts`)
- [x] M0-3 Prefix `api/v1` + CORS — _terverifikasi di `main.ts`_
- [x] M0-4 `GET /api/v1/health` — _diimplementasikan via `HealthModule`_
- [x] M0-5 Script root: `dev`, `build`, `lint`, `test`, `format` meneruskan ke paket (`pnpm -r`)

### M1

- [x] M1-1 `LogsModule` in-memory dengan Zod — _CRUD lengkap, deskripsi 1–5000 karakter, 409 tanggal duplikat, 404, DELETE 204, ParseUUIDPipe pada `:id`, StandardSchemaValidationPipe global_
- [x] M1-2 Filter `search` (case-insensitive pada deskripsi) dan endpoint `GET /logs/by-date/:date`

### M2

- [x] M2-1 `@nestjs/config` global + validasi env dengan Zod di `src/config/env.schema.ts`, template `apps/api/.env.example`
- [x] M2-2 Setup Prisma 7: `prisma.config.ts`, `schema.prisma` sesuai `docs/03-data-model.md`, driver adapter `@prisma/adapter-pg`, generator ke `src/generated/prisma`. Migrasi `init` dan `enable_rls` sukses diterapkan ke Supabase.
- [x] M2-3 `PrismaModule` (@Global) + `PrismaService` dengan PrismaPg adapter membaca `DATABASE_URL` dari `ConfigService`
- [x] M2-4 Helper `src/common/date.ts` (`toDbDate`, `fromDbDate`) + unit test tanggal batas (1 Jan, 31 Des, 29 Feb kabisat, bukti tidak bergeser zona waktu)
- [x] M2-5 Health check memeriksa database (`SELECT 1`), mengembalikan 503 dengan `"database": "down"` bila gagal + unit test mock
- [x] M2-6 Seed user dev (2 user dev: `dev-a`, `dev-b`) dan 10 logbook (`prisma db seed` berhasil dan terverifikasi)
- [x] M2-7 `docker-compose.yml` di root dengan service `postgres-test` (port 5433)

### M3

- [x] M3-1 `DevAuthGuard` sementara (`X-Dev-User-Email`) aktif hanya saat `DEV_AUTH_ENABLED=true` di lingkungan development & test.
- [x] M3-2 Refaktor `LogsService` dari in-memory ke database via Prisma. Semua operasi wajib menerima `userId` dan di-scope ketat. Menggunakan `findFirst({ where: { id, userId } })`, data milik user lain dibalas `404 Not Found`.
- [x] M3-3 Paginasi `page` (default 1) dan `limit` (1–100, default 20) dengan penghitungan `totalPages` di database via `$transaction([count, findMany])`. Filter `from`, `to` (validasi `from <= to`), dan `search` deskripsi case-insensitive. Validasi tanggal tolak lebih dari 1 hari di masa depan (+1 hari UTC server).
- [x] M3-4 Endpoint `GET /logs/by-date/:date` via Prisma memanfaatkan unique composite key `userId_date`.
- [x] M3-5 `DomainException` dan enum `ErrorCode` lengkap (`docs/04-api-spec.md`). `PrismaExceptionFilter` global.
- [x] M3-6 Response mapper `toLogResponse` dan `toLogListItemResponse`: memformat tanggal menjadi `YYYY-MM-DD`, menyembunyikan ID internal `userId`, dan menyertakan `attachmentCount`.
- [x] M3-7 Unit test lengkap (52 tests) dan E2E test (19 tests) dengan isolasi database lokal Docker (`localhost:5433`) yang diverifikasi oleh `db-safety-guard.ts`.

### M4

- [x] M4-1 `EncryptionService` AES-256-GCM di `src/common/crypto/` dengan format tersimpan `v1.<iv>.<tag>.<ciphertext>` base64url dan IV 12-byte acak tiap enkripsi.
- [x] M4-2 `GoogleOAuthService` di balik token injeksi `GOOGLE_OAUTH_SERVICE` dan `FakeGoogleOAuthService` untuk pengujian deterministik.
- [x] M4-3 `SessionsService` dengan token acak 32-byte (hash SHA-256 tersimpan di DB), rotasi atomik di dalam `$transaction`, dan deteksi pemakaian ulang (reuse detection) yang mencabut seluruh sesi aktif user.
- [x] M4-4 `AuthService` dan `AuthController`:
  - `POST /auth/google`: tukar code, upsert user by `googleId` (tidak menimpa refresh token lama bila Google tidak mengirim token baru), penentuan `driveStatus` (`NOT_CONNECTED`, `NEEDS_RECONNECT`, `CONNECTED`). Platform WEB menyimpan cookie `daydone_rt` (`HttpOnly`, `Path=/api/v1/auth`), platform MOBILE mengembalikan di body.
  - `POST /auth/refresh`: rotasi sesi dan pembaruan cookie web atau body mobile. Proteksi CSRF via header wajib `X-Requested-With: daydone-web`.
  - `POST /auth/logout`: `@Public()` diidentifikasi via refresh token (tetap bisa logout saat access token kedaluwarsa), membersihkan cookie dengan atribut path/sameSite/secure yang identik.
  - `GET /auth/me`: mengembalikan profil pengguna terautentikasi.
- [x] M4-5 `JwtAuthGuard` global (`APP_GUARD`) dengan algoritma `HS256` eksplisit dan verifikasi sesi aktif di database. Decorator `@CurrentUser()` mengembalikan `{ userId, sessionId }`. `DevAuthGuard` dihapus total.
- [x] M4-6 Halaman uji interaktif di `apps/api/tools/google-login-test/index.html` menggunakan Google Identity Services (GIS popup) diverifikasi langsung oleh pemilik menggunakan akun Google sungguhan (login Google popup, inspeksi profil `/auth/me`, rotasi token cookie `/auth/refresh`, pencabutan seluruh sesi pada deteksi reuse, dan logout membersihkan cookie terkonfirmasi sukses).
- [x] M4-7 Rate limiting `@nestjs/throttler` (global 100/menit, `/auth/*` 10/menit) dengan `AppThrottlerGuard` yang fleksibel untuk pengujian. Unit test (91 tests) dan E2E test (33 tests) lolos 100%.
- [x] M4-Refinements (Penyelarasan Kontrak & Uji Manual):
  - Penyelarasan status HTTP `POST /auth/google` dan `POST /auth/refresh` ke `200 OK` (`@HttpCode(HttpStatus.OK)`) sesuai `docs/04-api-spec.md`.
  - Penambahan field standar `error` (e.g. `"Conflict"`, `"Unauthorized"`) pada `DomainException` sesuai format error `docs/04-api-spec.md` + unit test.
  - Sentralisasi opsi Set-Cookie `daydone_rt` (`path: '/api/v1/auth'`, `httpOnly`, `sameSite`, `secure`, `maxAge`) via helper `getCookieOptions()` untuk memastikan pergantian cookie konsisten di browser tanpa duplikasi.
  - Pengujian E2E refresh berturut-turut pada web (`login -> refresh -> refresh lagi dengan cookie yang baru dirotasi -> keduanya 200`).

### M5

- [x] M5-1 Interface `StorageProvider` (`src/storage/storage.interface.ts`) + `InMemoryStorageProvider` untuk pengujian unit & E2E tanpa ketergantungan Google API.
- [x] M5-2 `GoogleDriveStorage` (`src/storage/google-drive.storage.ts`): autentikasi per user menggunakan refresh token yang didekripsi AES-256-GCM, retry backoff eksponensial (429/5xx), dan pemetaan error aman (`invalid_grant` -> 409 `DRIVE_RECONNECT_REQUIRED`, kuota penuh -> 507 `DRIVE_STORAGE_FULL`, fallback -> 502 `DRIVE_UNAVAILABLE`).
- [x] M5-3 `ensureAppFolder`: pembuatan folder aplikasi "DayDone" otomatis saat login pertama dan sebelum unggah. Aman terhadap race condition paralel via update kondisional (`updateMany({ where: { id, driveFolderId } })`). Jika folder di Drive dipindah ke Trash (`files.get` trashed: true) atau 404, sistem otomatis membuat folder baru.
- [x] M5-4 `ImageProcessorService` (`src/attachments/image-processor.service.ts`): konkurensi dibatasi `pLimit(2)`, auto-rotate EXIF orientation, resize batas dalam 2048x2048 px (`withoutEnlargement: true`), stripping seluruh EXIF metadata (termasuk koordinat GPS demi privasi), serta konversi pintar (PNG dipertahankan hanya bila memiliki transparansi `!isOpaque`, PNG opak dikonversi ke JPEG mozjpeg q82).
- [x] M5-5 Signed URL HMAC-SHA256 (`src/attachments/signed-url.service.ts`): URL bertanda tangan dengan verifikasi `timingSafeEqual` yang dilindungi oleh masa aktif pendek (5 menit; URL dapat dipakai ulang selama masa berlaku belum habis).
- [x] M5-6 `POST /logs/:id/attachments` (`src/attachments/attachments.service.ts`): alur all-or-nothing (validasi driveStatus -> validasi batas total <= 5 foto -> proses semua file via Sharp -> unggah Drive -> simpan DB dalam transaksi; kompensasi trash otomatis di Drive bila ada kegagalan).
- [x] M5-7 Endpoint konten publik bertanda tangan `GET /attachments/:id/content?token=...` (`StreamableFile`, `Cache-Control: private, max-age=300`, `X-Content-Type-Options: nosniff`) dan `GET /attachments/:id/url`.
- [x] M5-8 `DELETE /attachments/:id`: hapus lampiran dari database, rapikan kembali urutan nomor posisi (`position`), dan pindahkan file ke Trash Google Drive. Penghapusan logbook (`DELETE /logs/:id`) otomatis memindahkan seluruh file lampirannya ke Trash.
- [x] M5-9 `DELETE /users/me`: hapus akun pengguna permanen dengan konfirmasi `{ confirm: "HAPUS" }`, cabut token Google best-effort, cascade delete di database, dan hapus cookie sesi web tanpa menghapus file di Google Drive.
- [x] M5-Uji Manual Fase B (Verifikasi langsung oleh pemilik proyek dengan Google Drive sungguhan):
  - a. Foto kamera HP (resize + GPS hilang): OK
  - b. URL setelah 5 menit -> 401 Unauthorized: OK
  - c. Hapus foto -> file berpindah ke Trash Google Drive: OK
  - d. Cabut akses di Google -> 409 `DRIVE_RECONNECT_REQUIRED` -> login ulang memulihkan sesi: OK
  - e1. Folder dipindah ke Trash -> terdeteksi `files.get` id,trashed -> folder baru otomatis dibuat: OK
  - e2. Folder dihapus permanen -> 404 -> folder otomatis dibuat ulang saat unggah: OK
  - f. Validasi file (file ke-6 tolak 409 / file > 10 MB tolak 413 / bukan gambar tolak 415): OK
  - g. Hapus logbook berfoto -> seluruh file terkait di Google Drive berpindah ke Trash: OK
  - h. Hapus akun penguji (`DELETE /users/me`): OK

- [x] M6-1 Keamanan HTTP: `helmet` (`crossOriginResourcePolicy: { policy: 'cross-origin' }`, CSP false), konfigurasi `trust proxy` via env `TRUST_PROXY` (default 0), CORS dari `CORS_ORIGINS`, `app.enableShutdownHooks()`, serta e2e test throttler yang membedakan IP via `X-Forwarded-For` saat trust proxy aktif.
- [x] M6-2 OpenAPI / Swagger: terpasang `@nestjs/swagger`, rute interaktif di `/api/docs` dan spesifikasi JSON di `/api/docs-json`, dikontrol via `SWAGGER_ENABLED` (default true di non-prod). Seluruh endpoint didekorasi lengkap dengan skema autentikasi (Bearer JWT, Cookie `daydone_rt`), header `X-Requested-With`, multipart upload, dan kode error `ErrorCode` sesuai `docs/04-api-spec.md`.
- [x] M6-3 Structured Logging: terpasang `nestjs-pino`, `pino-http`, dan `pino-pretty` (dev). Request ID tracing (`X-Request-Id` otomatis dibuatkan UUID bila tidak ada dan dikembalikan di header response). Redaksi data sensitif otomatis untuk header (`authorization`, `cookie`, `set-cookie`), body request (`code`, `refreshToken`, `confirm`), dan custom URL serializer untuk query parameter `token` pada URL streaming lampiran (`token=[REDACTED]`).
- [x] M6-4 CI GitHub Actions (`.github/workflows/ci.yml`): otomatis terpicu pada push/PR ke `main`, menggunakan Node.js 24, pnpm 12.16.1, caching store, service container Postgres 17, `pnpm install --frozen-lockfile`, `prisma migrate deploy`, lint, build, unit test, e2e test, dan `pnpm audit --audit-level high`. Kerentanan transitif pada `undici` dan `tmp` diatasi dengan override root.
- [x] M6-5 Multi-stage Dockerfile: berbasis `node:24-slim`, 4-stage (`base`, `builder`, `deployer`, `runner`), menggunakan corepack pnpm, isolasi dependensi via `pnpm deploy --prod`, container berjalan sebagai user non-root `node`, script `start:prod` (`prisma migrate deploy && node dist/main.js`), dan `.dockerignore` ketat tanpa kebocoran secret atau artifact lokal.
- [ ] M6-6 Deploy API staging (Render / Railway) — _ditunda ke M9 sebagai M9-0_.

### M7 (Fase A — Fondasi Shared & Web)

- [x] M7-1 Inisialisasi `packages/shared` (`@daydone/shared`):
  - Skema Zod request dipindahkan dari `apps/api` (`log`, `auth`, `delete-user`).
  - Tipe domain dan response (`User`, `UserProfileResponse`, `DriveStatus`, `Log`, `LogListItem`, `Attachment`, `Paginated<T>`, `ApiError`).
  - Enum `ErrorCode` dan peta terpusat pesan bahasa Indonesia `ERROR_MESSAGES` + helper `getErrorMessage`.
  - Konstanta domain (`MAX_ATTACHMENTS = 5`, `MAX_FILE_SIZE_BYTES = 10 MB`, `MAX_DESCRIPTION_LENGTH = 5000`, MIME type, nama cookie, durasi signed URL).
  - Build ESM via `tsc` menghasilkan `dist/` dan deklarasi tipe `.d.ts`. Satu versi Zod untuk monorepo.
  - `apps/api` mengimpor dari `@daydone/shared` via `workspace:*`, menghilangkan duplikasi kode.
- [x] M7-2 Scaffold `apps/web`:
  - Vite + React 19 + TypeScript strict + Tailwind CSS v4 + React Router v7 + TanStack Query v5 + Lucide Icons.
  - Konfigurasi dev server port 5173 dengan `strictPort: true` (origin Google OAuth).
  - Setup pengujian unit & komponen via Vitest + Testing Library.
  - Template environment `.env.example` (`VITE_API_URL`, `VITE_GOOGLE_WEB_CLIENT_ID`).
- [x] M7-3 API Client (`apps/web/src/api/`):
  - Klien fetch terpusat dengan base URL dari env.
  - Penyimpanan token akses **HANYA di memori** (`accessToken` dan `currentUser`), dilarang localStorage/sessionStorage.
  - Header otomatis `Authorization: Bearer <token>` dan `credentials: 'include'`.
  - Header proteksi CSRF `X-Requested-With: daydone-web` untuk rute autentikasi (`/auth/refresh`, `/auth/logout`).
  - Single-flight refresh token: promise refresh bersama di tingkat modul. Menangani multiple concurrent 401s dan bootstrap ganda (misal React StrictMode) hanya dengan 1 panggilan ke server.
  - Penanganan error terstruktur via subclass `ApiError` dengan pemetaan pesan ramah bahasa Indonesia.
- [x] M7-4 Autentikasi Web & Routing:
  - Bootstrap otomatis saat aplikasi dibuka: memanggil `/auth/refresh` lalu `/auth/me` untuk memulihkan sesi dari cookie HttpOnly, disertai layar loading (`LoadingScreen`).
  - Halaman login (`/login`): tombol "Masuk dengan Google" memanfaatkan Google Identity Services (GIS popup `initCodeClient`) dengan scope `openid email profile drive.file`, platform `WEB`, redirectUri `postmessage`.
  - Protected routes (`ProtectedRoute`) dan public-only routes (`PublicRoute`).
  - Aksi logout (`POST /auth/logout`) yang membersihkan sesi di memori dan mengarahkan kembali ke `/login`.
- [x] M7-5 Pembaruan Build & Dockerfile:
  - Dockerfile multi-stage diperbarui untuk menyertakan `packages/shared` dan mem-build-nya sebelum `apps/api`.
  - `pnpm build`, `pnpm lint`, dan `pnpm test` lolos 100% di seluruh paket monorepo.

### M7 (Fase B — Fitur Logbook Web Dashboard)

- [x] M7-6 Helper Tanggal Lokal & Format Indonesia (`apps/web/src/lib/date.ts`):
  - `getTodayLocalDateString()` menghitung tanggal lokal `YYYY-MM-DD` perangkat tanpa offset UTC.
  - `parseLocalDate()` mencegah pergeseran zona waktu saat parsing `YYYY-MM-DD`.
  - Format Indonesia berbasis `Intl.DateTimeFormat('id-ID')`.
- [x] M7-7 TanStack Query Hooks (`apps/web/src/api/logs.ts`):
  - `useLogsList`, `useLogByDate`, `useLogDetail`, `useCreateLog`, `useUpdateLog`, `useDeleteLog` dengan invalidasi otomatis.
- [x] M7-8 Layout Responsif & Header (`apps/web/src/components/layout/app-layout.tsx`):
  - Sticky header dengan `UserAvatar` (fallback inisial), badge status Drive, dan tombol Logout.
- [x] M7-9 Kartu "Hari Ini" (`apps/web/src/components/dashboard/today-card.tsx`):
  - Deteksi logbook hari ini (`GET /logs/by-date/:today`), menampilkan ajakan menulis bila belum ada atau tautan detail bila sudah dibuat.
- [x] M7-10 Daftar Logbook, Filter & Paginasi (`apps/web/src/pages/dashboard-page.tsx`):
  - Input pencarian (debounce 300ms) + filter tanggal `from` dan `to` (max = hari ini).
  - State filter dan nomor halaman tersimpan di URL search params (`useSearchParams`) sehingga tombol Back mempertahankan kondisi filter sebelumnya; perubahan filter otomatis mereset halaman ke 1.
  - `LogCard` menampilkan tanggal lokal, snippet deskripsi, jumlah foto, dan thumbnail foto pertama dengan fallback placeholder.
  - State `EmptyState` (untuk daftar kosong atau pencarian nihil), `ErrorState` (dengan tombol "Coba Lagi"), dan `ListSkeleton`.
- [x] M7-11 Form Buat & Ubah Logbook (`apps/web/src/pages/log-form-page.tsx`):
  - Validasi Zod DTO dari `@daydone/shared` via custom `zodResolver` kompatibel Zod 4.
  - Tanggal TIDAK di-disable pada mode ubah (mendukung US-07).
  - Input tanggal dibatasi `max = hari ini` lokal.
  - Counter karakter deskripsi (`X / 5000`).
  - Penanganan error 409 `LOG_DATE_CONFLICT` pada mode buat maupun ubah dengan pesan jelas dan tautan "Buka logbook tanggal itu" (`existingLogId`).
  - Tombol Simpan disabled saat mutasi berjalan untuk mencegah klik ganda.
  - Konfirmasi unsaved changes via `useBlocker` React Router dan event `beforeunload`.
- [x] M7-12 Detail Logbook & Hapus (`apps/web/src/pages/log-detail-page.tsx`):
  - Deskripsi disajikan sebagai teks murni (`whitespace-pre-wrap`), dilarang `dangerouslySetInnerHTML`.
  - Halaman 404 ramah pengguna (`NotFoundState`) saat logbook tidak ditemukan.
  - Dialog konfirmasi hapus modal (`ConfirmModal`) sebelum mutasi `DELETE /logs/:id`.
- [x] M7-Fase B Verifikasi Manual (Dikonfirmasi oleh pemilik):
  - Buat logbook baru & sinkronisasi navigasi: OK
  - Detail logbook menampilkan tanggal dan deskripsi: OK
  - Ubah logbook & Hapus logbook: OK
  - Penyelarasan kontrak response logbook tunggal (objek `Log` langsung tanpa wrapper `data`): OK

### M7 (Fase C — Foto Dokumentasi, Google Drive & Pengaturan Akun)

- [x] M7-13 Penguatan Concurrency Backend API (`apps/api/src/attachments/attachments.service.ts`):
  - Pessimistic row locking PostgreSQL: `SELECT id FROM "log_entries" WHERE id = $1::uuid AND "userId" = $2::uuid FOR UPDATE` di dalam `prisma.$transaction`.
  - Pengecekan ulang jumlah lampiran di bawah kunci transaksi; bila paralel upload melebihi batas 5, request kalah balapan deterministik ditolak dengan `409 ATTACHMENT_LIMIT_REACHED` dan file di Drive di-trash secara otomatis.
  - E2E concurrency test di `apps/api/test/attachments.e2e-spec.ts` memverifikasi 2 upload paralel melebihi 5 foto menghasilkan tepat 1 sukses (201) dan 1 ditolak (409).
- [x] M7-14 Klien Unggah XHR & Progress Tracking (`apps/web/src/api/attachments.ts` & `photo-upload-dropzone.tsx`):
  - `uploadAttachmentXHR` menggunakan `XMLHttpRequest` dan `upload.onprogress` untuk memantau progress akurat (0–100%) per file.
  - Validasi sisi klien: format MIME (`image/jpeg`, `image/png`, `image/webp`), batas ukuran 10 MB per file, dan sisa kuota (maksimal 5 foto per logbook).
  - Unggah berurutan (sequential) untuk stabilitas jaringan dan visualisasi status per item (Menunggu, Mengunggah, Selesai, Gagal).
- [x] M7-15 Galeri Foto & Lightbox Modal (`apps/web/src/components/attachments/`):
  - `PhotoGallery`: grid thumbnail foto responsif, tombol hapus per foto dengan dialog konfirmasi `ConfirmModal`, dan fail-safe `onError` yang otomatis me-refresh query detail saat signed URL kedaluwarsa.
  - `PhotoLightbox`: modal fullscreen dengan navigasi keyboard lengkap (`Escape` untuk menutup, `ArrowLeft` dan `ArrowRight` untuk berpindah foto), image counter, dan trap fokus.
  - Penyesuaian query cache `staleTime: 4 * 60 * 1000` (< 5 menit) pada `useLogDetail`.
- [x] M7-16 Banner Status Google Drive & Rekoneksi OAuth (`apps/web/src/components/drive/drive-banner.tsx`):
  - Komponen banner di Dashboard dan halaman detail untuk kondisi `NOT_CONNECTED` dan `NEEDS_RECONNECT`.
  - Tombol rekoneksi memicu popup Google Identity Services (GIS) `initCodeClient` dengan parameter wajib `prompt: 'consent'` agar Google selalu mengembalikan refresh token baru.
- [x] M7-17 Halaman Pengaturan Akun & Hapus Akun (`apps/web/src/pages/settings-page.tsx` & `api/users.ts`):
  - Rute baru `/settings` terdaftar di bawah `ProtectedRoute` dan `AppLayout` dengan tombol pintasan di header.
  - Rincian profil pengguna, kartu status koneksi Google Drive, dan tombol keluar.
  - Danger Zone: penjelasan penghapusan akun (data DB terhapus, foto di Drive tetap ada) dengan modal konfirmasi ketat mewajibkan pengetikan kata `"HAPUS"` huruf kapital persis sebelum eksekusi `DELETE /users/me`.
- [x] M7-18 Pengujian Lengkap Monorepo:
  - Unit & component tests untuk Dropzone, Galeri, Lightbox, Banner Drive, dan Halaman Pengaturan lolos 100% (43 tests di `apps/web`, 145 tests di `apps/api`, 8 tests di `packages/shared`). Total 196 unit tests.
  - Build dan lint seluruh paket monorepo lolos tanpa peringatan atau error (`pnpm -r build`, `pnpm -r lint`).
- [x] M7-Fase C Verifikasi Manual (Dikonfirmasi oleh pemilik proyek di browser):
  - Unggah foto dengan progress bar XHR (terverifikasi 4 foto dokumentasi berhasil diunggah langsung ke Google Drive): OK
  - Galeri foto dokumentasi tampil responsif dengan aspek rasio rapi & thumbnail tajam: OK
  - Indikator sisa kuota dinamis foto (4/5 foto tersimpan, sisa kuota: 1 foto): OK
  - Lightbox modal layar penuh dengan navigasi keyboard: OK
  - Hapus foto dengan modal konfirmasi & file otomatis dipindahkan ke Google Drive Trash: OK
  - Banner peringatan status Google Drive & Halaman Pengaturan (`/settings`) dengan dialog konfirmasi ketik "HAPUS": OK

### Persiapan Rilis M9 (Produksi)

- [x] Konfigurasi SPA fallback rewrite di [apps/web/vercel.json](file:///D:/website/DayDone/apps/web/vercel.json) (`/(.*)` -> `/index.html`) untuk hosting Vercel.
- [x] Pembaruan `.dockerignore` untuk mengecualikan direktori web, mobile, dokumen, dan artefak saat build kontainer API.
- [x] Optimasi bundle chunking Rollup di Vite (`manualChunks`) memisahkan `react-vendor` dan `query-vendor` (menghilangkan warning >500 kB).
- [x] Penambahan validasi skema lingkungan untuk `COOKIE_SAMESITE=none` wajib berpasangan dengan `COOKIE_SECURE=true`.
- [x] Penambahan panduan konfigurasi environment produksi di `apps/api/.env.example`.

### Perbaikan hasil audit (14 November 2026, pengembangan lokal)

- [x] Pembersihan tabel `sessions`: sesi kedaluwarsa atau dicabut > 7 hari dihapus best-effort saat login dan setelah rotasi refresh (sesi yang baru dicabut tetap disimpan untuk deteksi reuse).
- [x] `JwtAuthGuard` mengembalikan 401 dengan `code: "SESSION_EXPIRED"` (sebelumnya tanpa `code`); `docs/04-api-spec.md` diperbarui.
- [x] Revoke token Google dipindah dari `UsersService` ke `GoogleOAuthService.revokeToken` (fake ikut diperbarui).
- [x] `POST /auth/google` (WEB) mencabut sesi lama dari cookie `daydone_rt` saat login ulang / reconnect Drive; kegagalan pencabutan tidak menggagalkan login.
- [x] `LogsService.update/remove` memakai `updateMany/deleteMany` dengan `{ id, userId }` (atomik, sesuai aturan #3).
- [x] `ObserveModule` hanya dimuat bila `OBSERVE_APP_KEY` dan `OBSERVE_APP_SECRET` terisi; tidak ada lagi telemetri dengan kunci placeholder.
- [x] `main.ts` membaca `PORT`, `CORS_ORIGINS`, `TRUST_PROXY` dari `ConfigService` tervalidasi.
- [x] `pnpm audit` bersih (override `minimatch`, `@nestjs/cli` ke 12.0.12).
- [x] Web: 401 dari `/auth/me` kini memicu refresh (pengecualian hanya `/auth/google`, `/auth/refresh`, `/auth/logout`); status login reaktif lewat `useSyncExternalStore`.
- [x] Bug test e2e lampiran: tanggal `2026-10-24` bentrok dengan test lain, diganti `2026-10-25`. Seluruh e2e (55) lolos.
- [x] **Selesai 6 Desember 2026** — ketiga utang yang sebelumnya ditunda ke M9:
  - `CMD` Dockerfile: `CMD ["pnpm", "run", "start:prod"]` diganti `ENTRYPOINT ["/app/docker-entrypoint.sh"]` yang menjalankan `node dist/main.js` langsung. **Penyebab kegagalan deploy lama akhirnya terbukti** dengan menjalankan image hasil build: `pnpm` sebagai user `node` membuat corepack **mengunduh binary pnpm dari internet saat kontainer menyala**, lalu pnpm melaporkan `/app/node_modules has to be recreated - unexpected store location` dan mulai **menginstal ulang dependency saat boot** sehingga port tidak pernah terbuka sebelum healthcheck platform habis. Migrasi dipisah dari perintah start (opsional lewat `RUN_MIGRATIONS_ON_START=true`) agar migrasi gagal tidak menahan server menyala.
  - `COOKIE_SAMESITE` lintas situs: `render.yaml` diubah ke `none` (web Vercel dan API Render beda site, `lax` tidak akan terkirim pada `POST /auth/refresh`), dengan catatan batasan cookie pihak ketiga di Safari/Firefox dan custom domain satu induk sebagai solusi sebenarnya (`docs/10` bagian 6.1). Atribut cookie disentralisasi di `apps/api/src/common/cookie.ts` + test yang memastikan opsi `clear` identik dengan opsi `set` kecuali `maxAge`.
  - Swagger di `render.yaml`: `SWAGGER_ENABLED` diubah ke `"false"` karena `/api/docs` tidak terproteksi. Terverifikasi `/api/docs` membalas 404 di kontainer produksi.
  - Verifikasi nyata: image `docker build` sukses, kontainer menyala dengan `NODE_ENV=production` + `COOKIE_SAMESITE=none`, `/api/v1/health` membalas `200 {"status":"ok","database":"up"}`, dan Prisma CLI terbukti memuat `prisma.config.ts` di dalam image tanpa loader TS tambahan. Juga terkonfirmasi dari dokumentasi Render bahwa `preDeployCommand` hanya tersedia di instance berbayar, sehingga free plan menjalankan `migrate deploy` manual sebelum deploy.

### FR-13 Statistik bulanan & M8-1 Scaffold Mobile (14 November 2026)

- [x] `GET /api/v1/logs/stats?month=YYYY-MM` → `{ month, totalThisMonth, totalAllTime, loggedDates }`, di-scope `userId`, schema `logStatsQuerySchema` di `@daydone/shared`, spec diperbarui. Unit + e2e (lintas user, 400, 401) lolos; branch coverage `logs.service.ts` 97,9%.
- [x] Web: kartu "Ringkasan <bulan>" di dashboard — logbook bulan ini, total logbook, dan hari kerja (Sen–Jum) tanpa logbook sampai hari ini (dihitung di client dengan tanggal lokal). Setiap hari kosong adalah tautan ke `/logs/new?date=YYYY-MM-DD`; form buat logbook membaca `?date=`. Stats ikut ter-invalidasi karena query key berada di bawah prefix `['logs']`.
- [x] M8-1: `apps/mobile` Expo SDK 58 + expo-router + TS; Metro dikonfigurasi untuk monorepo pnpm; `lib/api-client.ts` (access token di memori, refresh token di SecureStore, refresh single-flight lewat body) + 9 unit test; `lib/auth-store.ts`; README cara menjalankan dengan API lokal & prasyarat Windows Android.
- [x] M8-1 AC "development build jalan di Android" terverifikasi langsung di perangkat fisik Samsung Galaxy A33 5G (`SM_A336E`) via USB (`adb reverse` port 3000 & 8081), APK terpasang, Metro mengirim 1.432 modul tanpa error, dan layar login DayDone tampil normal.
- [x] M8-2: Login Google native (`@react-native-google-signin/google-signin`) dengan `serverAuthCode` (`offlineAccess: true`, `forceCodeForRefreshToken: true`, scope `drive.file`), `lib/google-signin.ts`, sinkronisasi `signOutGoogle()` di `auth-store.ts`, serta state loading & alert error di `app/(auth)/login.tsx`. Terverifikasi login & masuk ke Beranda di perangkat Android fisik via USB.
- [x] M8-3: Beranda mobile aktif — `QueryClientProvider` di `app/_layout.tsx`, `lib/logs-api.ts` (`useLogByDate` dengan pemetaan 404 → `null` & `useLogStats`), helper bulan lokal di `lib/date.ts` + unit test, kartu status logbook hari ini nyata, ringkasan bulanan, serta _pull-to-refresh_ (`RefreshControl`) di `app/(tabs)/index.tsx`. Terverifikasi di perangkat Android fisik.
- [x] M8-4: Daftar & Detail Logbook mobile — perluasan `lib/logs-api.ts` (`useLogsList` infinite query, `useLogDetail` dengan `staleTime` 4 menit, `useDeleteLog` invalidasi `['logs']`, + 4 unit test di `lib/logs-api.spec.ts`), layar daftar `app/(tabs)/logs.tsx` (pencarian debounce 300ms, `FlatList`, _pull-to-refresh_, _infinite scroll_, 4 state), serta layar detail `app/logs/[id]/index.tsx` (galeri foto + fail-safe refetch `onError` signed URL, lightbox `Modal` layar penuh, tombol Hapus dengan konfirmasi `Alert`, dan penanganan 404). Terverifikasi di perangkat Android fisik.
- [x] M8-5: Form Buat & Ubah Logbook mobile (Pure-JS Logic-First, tanpa rebuild native) — `useCreateLog` & `useUpdateLog` invalidasi `['logs']`, helper validasi Zod `@daydone/shared` + ekstraksi `409 LOG_DATE_CONFLICT` (`getLogDateConflict`, `validateLogFormInput`, `resolveInitialFormDate`), helper tanggal lokal `isValidDateString`, `shiftLocalDateString`, & `getMissingWeekdays` + unit test (28 tests di `apps/mobile`), komponen bersama `components/log-form.tsx` (kontrol tanggal pintasan Hari Ini/Kemarin + stepper `←`/`→` + input `YYYY-MM-DD`, tanggal tetap bisa diubah di mode edit, counter karakter `X / 5000`, callout 409 + tombol "Buka logbook tanggal itu", proteksi double-submit & `usePreventRemove` unsaved changes), rute `app/logs/new.tsx` & `app/logs/[id]/edit.tsx`, serta koneksi navigasi dari Beranda (termasuk chip hari kerja kosong), Daftar (`+ Buat`), dan Detail (`Ubah Logbook`). Terverifikasi di perangkat Android fisik.
- [x] M8-6: Foto Dokumentasi mobile (Kamera, Galeri, Unggah Multipart XHR & Hapus Foto) — instalasi `expo-image-picker@~58.0.10` + konfigurasi izin Android (`CAMERA`, `READ_MEDIA_IMAGES`) & plugin di `app.json` (tetap mempertahankan `./plugins/with-android-cmake` & pengecualian `react-native.config.js`), helper izin kamera/galeri `lib/image-picker.ts`, data layer `lib/attachments-api.ts` (validasi MIME/ekstensi Android/ukuran 10 MB/kuota 5 foto, `uploadAttachmentXHR` dengan progress 0–100% + auto-refresh 401 1x, antrean sequential `runSequentialUploadQueue`, `useDeleteAttachment` invalidasi `['logs']`) + 10 unit test di `lib/attachments-api.spec.ts`, serta integrasi penuh di `app/logs/[id]/index.tsx` (indikator kuota dinamis, tombol Kamera/Galeri, progress bar per file, hapus foto per thumbnail & di Lightbox). Terverifikasi di perangkat Android fisik.
- [x] M8-7: Banner Google Drive & Rekoneksi OAuth, Layar Pengaturan Akun & Danger Zone Hapus Akun (Pure-JS, penutup Logic-First Mobile MVP) — penambahan `preserveSessionOn401` di `lib/api-client.ts` & `forcePrompt` di `lib/google-signin.ts` agar batal/error rekoneksi Drive tidak pernah memutus sesi aktif; `runDriveReconnectFlow` & `shouldShowDriveBanner` di `lib/drive-status.ts`; `reconnectGoogleDrive` + `queryClient.clear()` saat logout/auth-failure di `lib/auth-store.ts`; `useDeleteAccount` & validasi `deleteUserSchema` (`"HAPUS"`) di `lib/users-api.ts`; unit test tambahan di `drive-status.spec.ts`, `api-client.spec.ts`, dan `users-api.spec.ts`; komponen `components/drive-banner.tsx` terpasang di Beranda dan Detail Logbook; serta tab baru **Akun** (`app/(tabs)/settings.tsx`) berisi profil + fallback inisial, status & rekoneksi Drive, konfirmasi Logout, dan Modal Danger Zone ketik `"HAPUS"` persis. **Terverifikasi langsung di perangkat Android fisik (6 Desember 2026)** setelah integrasi Design System FigCraft Track 2 (lihat bagian Track 2 Mobile di bawah).
- [x] Audit aksesibilitas login page & Google button (NFR-08): atribut `role="alert"`, `aria-hidden="true"`, dan `focusable="false"`.
- [x] Unit test komprehensif `LoginPage` & `GoogleLoginButton` (`apps/web/src/pages/login-page.spec.tsx` — 7 tests lolos 100%).
- [x] Eliminasi seluruh peringatan `act(...)` pada `auth-context.spec.tsx` (wrapping `clearSession` dalam `act` di `afterEach`).
- [x] Sinkronisasi skrip native run `expo run:android` dan `expo run:ios` di `apps/mobile/package.json`.

### Integrasi Design System FigCraft — Track 1 Web (`docs/09-ui-integration-plan.md`)

- [x] **W1 — Fondasi Token, Font, ThemeProvider, Primitif UI & Komponen Shared (`apps/web`)**:
  - Memuat Google Fonts `Poppins` (600, 700) untuk heading/display dan `Inter` (400, 500, 600, 700) untuk body di `apps/web/index.html`, serta menyelaraskan `<meta name="theme-color" content="#5B4AD6" />` dan kelas dasar `bg-canvas text-primary`.
  - Menerapkan seluruh 41 token FigCraft v2.0 (27 warna Light + 27 override Dark pada `[data-theme="Dark"]`, 6 radius konsentris, 8 skala spacing), `@custom-variant dark`, alias semantik pastel (`bento-amber`, `bento-sky`, `bento-lilac`, `bento-periwinkle`, `border-default`, `border-strong`), tipografi `--font-display`/`--font-sans`, serta aturan `prefers-reduced-motion` di `apps/web/src/index.css`.
  - Menambahkan helper `cn()` (`apps/web/src/lib/cn.ts`) dan `ThemeProvider` (`apps/web/src/theme/theme-context.tsx`) dengan key `daydone_theme` di dalam `try/catch`, menyinkronkan atribut `data-theme="Dark"` pada `<html>`, default Light, terpasang di `apps/web/src/App.tsx`, beserta 5 unit test (`theme-context.spec.tsx`).
  - Membuat 3 primitif UI standar Soft Pastel Bento: `Button` (pill, `min-h-[44px]`, 9 varian), `Badge` (6 varian + opsi dot), dan `Card` (radius `bento`/`hero`/`md`) di `apps/web/src/components/ui/`.
  - Memperbarui visual 6 komponen shared tanpa mengubah kontrak props, aksesibilitas, maupun logika OAuth/API: `ConfirmModal`, `DriveBanner`, `UserAvatar`, `ErrorState`, `NotFoundState`, dan `LoadingSkeleton`. (`AppLayout` dan seluruh halaman dibiarkan utuh sesuai cakupan W1.)
  - Verifikasi penuh lolos 100%: `pnpm lint` (0 warning, 0 error), `pnpm build` (chunk utama web 457,80 kB — tanpa warning > 500 kB), dan `pnpm test` (317/317 test lolos di seluruh monorepo, termasuk 84 test di `apps/web`).
- [x] **W2 — App Shell Fixed Left Sidebar (`256px`) & Halaman Login Split-Screen (`apps/web`)**:
  - Redesign `AppLayout` (`apps/web/src/components/layout/app-layout.tsx`) ke **Fixed Left Sidebar (`256px`)** desktop (`lg:flex`) bergaya Komponen `06B`: brand `DD DayDone`, 3 item navigasi (**Hari Ini & Ringkasan** `/`, **Daftar Logbook** `/#daftar-logbook` sementara sebelum rute `/logs` di W3, **Pengaturan** `/settings`) dengan state aktif `bg-dock text-inverse rounded-pill` + `aria-current="page"`, mini card status Google Drive semantik, profil akun (`UserAvatar`), dan tombol **Keluar**.
  - Menambahkan top bar & navigation drawer responsif untuk viewport mobile/tablet (`360px–1023px`) dengan `role="dialog"`, `aria-modal="true"`, `inert` pada shell utama saat drawer terbuka, manajemen fokus buka/tutup, serta tutup via `Escape` maupun klik backdrop. Skip-link (*"Lewati ke konten utama"*) dan auto-scroll tetap utuh; toggle Dark Mode belum diekspos (sesuai jadwal W4).
  - Redesign `LoginPage` (`apps/web/src/pages/login-page.tsx`) ke **Split-Screen 2 panel** sesuai Frame `01`: panel kiri kanvas `bento-periwinkle` (`#B8AAFF`) + brand `DD DayDone` + headline Poppins Bold + 3 mini bento pastel (`bento-amber`, `bento-sky`, `bento-lilac`); panel kanan kartu autentikasi `rounded-hero` + `GoogleLoginButton` bergaya tactile dark pill (`min-h-[48px]`, logika GIS `initCodeClient` dan atribut aksesibilitas NFR-08 utuh) + callout transparansi izin Emerald `drive.file`.
  - Penambahan 4 unit test `AppLayout` (`apps/web/src/components/layout/app-layout.spec.tsx`) serta penyesuaian microcopy pada test #1 `login-page.spec.tsx` (seluruh 7 test login lolos tanpa `act(...)` warning).
  - Verifikasi penuh lolos 100%: `pnpm lint` (0 warning, 0 error), `pnpm build` (chunk utama web `467,82 kB` — tanpa warning > 500 kB), dan `pnpm test` (321/321 test lolos di seluruh monorepo, termasuk 88 test di `apps/web`).
- [x] **W3 — Dashboard Bento, Weekly Date Pill Strip & Daftar Logbook (`apps/web`)**:
  - Menambahkan helper kalender lokal murni di `apps/web/src/lib/date.ts` (`shiftLocalDateString`, `getCurrentWeekDates`, `calculateLogStreak`) + unit test lintas bulan & akhir pekan di `date.spec.ts`, serta opsi `enabled` backwards-compatible pada `useLogStats` untuk minggu lintas bulan tanpa request ekstra.
  - Membuat komponen baru `WeeklyDateStrip` (`apps/web/src/components/dashboard/weekly-date-strip.tsx` + `weekly-date-strip.spec.tsx`) bergaya Komponen `03` & Frame `02` (7 kapsul Sen–Min, hari ini kapsul gelap `#111827`, klik tanggal terisi memfilter daftar, kapsul kuning hari kerja kosong menuju `/logs/new?date=YYYY-MM-DD`, dan tanggal mendatang non-aktif).
  - Refaktor penuh `DashboardPage` (top bar personal + Row 1 Hero Bento + Row 2 3 KPI Pastel Bento + Row 3 `#daftar-logbook` + guard `?page` anti-NaN), `TodayCard` (Hero Periwinkle vs Emerald Soft + streak aktif), `MonthStatsCard` (3 kartu Pastel Bento Amber/Sky/Lilac + chip hari kerja kosong), `LogFilterBar` (`role="search"`, debounce 300ms bebas re-arm timer, sinkronisasi `from <= to`, tombol cepat *Bulan Ini* & *Reset*), `LogCard` (pastel date pill bergantian + guard `failedUrl` anti infinite retry), `Pagination`, `EmptyState`, serta penambahan guard unmount `isMountedRef` & anti double-click pada `DriveBanner`.
  - Audit warna legacy (`slate-*`, `indigo-*`, `gray-*`, `emerald-*`, `amber-*`, `red-*`) pada seluruh file W3 = **0 temuan**.
  - Verifikasi penuh monorepo lolos 100%: `pnpm lint` (0 warning, 0 error), `pnpm build` (chunk utama web `478,44 kB`, 0 warning > 500 kB), dan `pnpm test` (**328/328 test lolos**, termasuk 95 test di `apps/web` tanpa warning `act(...)`/stderr).
- [x] **W4 — Detail Logbook, Galeri Foto, Upload XHR & Lightbox (`apps/web`)**:
  - Menambahkan aturan CSS `.dd-progress` untuk elemen native `<progress>` (aturan `::-webkit-progress-value` & `::-moz-progress-bar` terpisah + status `completed`/`error`) di `apps/web/src/index.css`.
  - Memperkuat `ConfirmModal` (`apps/web/src/components/common/confirm-modal.tsx`): backdrop gelap `bg-black/60` yang konsisten di Light & Dark Mode, `useId()` untuk `aria-labelledby`/`aria-describedby`, fokus awal pada tombol aman (*Batal*), focus trap `Tab`/`Shift+Tab`, dan pengembalian fokus saat ditutup.
  - Refaktor `PhotoLightbox` (`apps/web/src/components/attachments/photo-lightbox.tsx`) sesuai Frame `06B`: top bar counter pill + nama file + info EXIF GPS + tombol pill `Tutup (Esc)`, **thumbnail strip navigasi bawah**, fallback gambar gagal muat, pemisahan efek lifecycle vs keyboard agar tidak mencuri fokus saat ganti foto, focus trap, clamp `safeIndex`, dan pengembalian fokus.
  - Refaktor `PhotoGallery` (`apps/web/src/components/attachments/photo-gallery.tsx`) ke token FigCraft dengan fail-safe `onError` maksimal 1x refetch per ID (`refetchedIdsRef`), reset saat `logId` berubah, pemulihan via `onLoad`, dan guard unmount/anti double-delete.
  - Refaktor `PhotoUploadDropzone` (`apps/web/src/components/attachments/photo-upload-dropzone.tsx`) sesuai Komponen `07B`: perbaikan bug kritis **`URL.revokeObjectURL` prematur** (pelacakan eksplisit via `previewUrlsRef`, validasi seluruh file sebelum membuat Object URL, cleanup hanya pada ganti batch / *Tutup* / unmount), native `<progress>` bar + polite live region `role="status"`, dan guard `isUploadingRef` + `isMountedRef`.
  - Refaktor `LogDetailPage` (`apps/web/src/pages/log-detail-page.tsx`) ke layout 2-kolom desktop (`7:5`) sesuai Frame `06A`: header tanggal `bento-sky` + badge Drive + deskripsi teks murni (`whitespace-pre-wrap`), tombol pill *Salin Teks* dengan `copyTimerRef` cleanup anti-leak, alert error mutasi hapus, dan panel kanan Galeri + Dropzone berbadge sisa kuota.
  - Penambahan 4 unit/component test baru pada `photo-gallery.spec.tsx`, `photo-upload-dropzone.spec.tsx`, dan `log-detail-page.spec.tsx`. Audit warna legacy W4 = **0 temuan**.
  - Verifikasi penuh monorepo lolos 100%: `pnpm lint` (0 warning, 0 error), `pnpm build` (chunk utama web `487,05 kB`, 0 warning > 500 kB), dan `pnpm test` (**332/332 test lolos**, termasuk 99 test di `apps/web` tanpa warning `act(...)`/stderr).
- [x] **W5 — Form Buat & Ubah Logbook (`/logs/new` & `/logs/:id/edit`, `apps/web`)**:
  - Menambahkan helper `isValidLocalDateString` di `apps/web/src/lib/date.ts` (+ unit test di `date.spec.ts`) untuk memvalidasi tanggal kalender lokal nyata pada query `?date=YYYY-MM-DD` dan menolak tanggal mustahil (`2026-02-31`) maupun masa depan (`> today`).
  - Refaktor `LogFormPage` (`apps/web/src/pages/log-form-page.tsx`) ke layout 2-kolom desktop (`7:5`) sesuai FigCraft Frame `05` & Komponen `07A`: pintasan pill *Hari Ini* / *Kemarin*, input tanggal tetap aktif di mode edit (US-07) dengan highlight error/konflik, validasi Zod v4 `@daydone/shared`, live counter pill `X / 5000 karakter`, callout `409 LOG_DATE_CONFLICT` + tautan `Buka logbook tanggal itu`, atribut `aria-invalid` & `aria-describedby` dinamis, serta panel kanan Lampiran Foto (`PhotoGallery` + `PhotoUploadDropzone` pada mode edit; kartu panduan pastel pada mode buat).
  - Penguatan anti-bug: `allowNavigationRef` sinkron agar redirect pasca simpan sukses tidak terblokir `useBlocker`, `isSubmittingRef` + `disabled={isPending}` untuk anti double-submit, `initializedLogIdRef` agar refetch detail pasca unggah/hapus foto di mode edit tidak menghapus ketikan belum tersimpan, serta `isMountedRef` + cleanup `beforeunload`.
  - Penambahan 3 test kasus baru di `log-form-page.spec.tsx` (proteksi unsaved changes `useBlocker` + `beforeunload`, anti double-submit + redirect sukses bebas blocker, serta validasi query `?date=` mustahil/masa depan). Audit warna legacy W5 = **0 temuan**.
  - Verifikasi penuh monorepo lolos 100%: `pnpm lint` (0 warning, 0 error), `pnpm build` (chunk utama web `492,85 kB`, 0 warning > 500 kB), dan `pnpm test` (**336/336 test lolos**, termasuk 103 test di `apps/web` tanpa warning `act(...)`/stderr).
- [x] **W6 — Pengaturan Akun (`/settings`), Switcher Tema (`Light`/`Dark`/`System`) & Final Polish Audit (`apps/web`)**:
  - Memperluas `ThemeProvider` (`apps/web/src/theme/theme-context.tsx`) mendukung 3 mode `'light' | 'dark' | 'system'` dengan `resolvedTheme`, `systemTheme`, listener real-time `prefers-color-scheme`, sinkronisasi lintas tab lewat event `storage`, dan sinkronisasi `<meta name="color-scheme">` (+ 2 unit test baru di `theme-context.spec.tsx`).
  - Menambahkan `<meta name="color-scheme" content="light dark" />` dan skrip inline anti-FOUC (dalam `try/catch`) di `apps/web/index.html`.
  - Refaktor `SettingsPage` (`apps/web/src/pages/settings-page.tsx`) sesuai FigCraft Frame `07A` & `07B`: kartu Profil Hero Periwinkle + strip keamanan Cookie HttpOnly, kartu **Preferensi Tampilan** dengan segmented `radiogroup` (*Terang* / *Gelap* / *Sistem* + info tema OS saat ini), kartu Integrasi Google Drive dengan rekoneksi `prompt: 'consent'` + `invalidateQueries()` + guard unmount/double-click, dan Zona Berbahaya + Modal Konfirmasi `"HAPUS"` dengan callout jaminan privasi Emerald, global `Escape`, focus trap `Tab`/`Shift+Tab`, serta pengembalian fokus (+ 2 test baru di `settings-page.spec.tsx` dan wrapping `<ThemeProvider>` di `test-utils.tsx`).
  - Menyapu tuntas sisa warna legacy terakhir di `LoadingScreen` (`apps/web/src/components/loading-screen.tsx`) sehingga audit seluruh `apps/web/src` mencapai **0 sisa class warna hardcoded**, **0 pemakaian `dangerouslySetInnerHTML`**, dan hanya `daydone_theme` yang mengakses `localStorage`.
  - Menambahkan manual chunk `'form-vendor': ['react-hook-form', 'zod']` di `apps/web/vite.config.ts`, menurunkan chunk utama web menjadi `373,42 kB` (CSS menyusut ke `51,27 kB`).
  - Verifikasi penuh monorepo lolos 100%: `pnpm lint` (0 warning, 0 error), `pnpm build` (chunk utama web `373,42 kB`, 0 warning > 500 kB), dan `pnpm test` (**340/340 test lolos**, termasuk 107 test di `apps/web` tanpa warning `act(...)`/stderr).

### Integrasi Design System FigCraft — Track 2 Mobile (`docs/09-ui-integration-plan.md`)

> Catatan: rencana integrasi menunjuk `uiux/tokens/daydone-tokens.json` sebagai sumber token, tetapi direktori `uiux/` tidak pernah ikut di-commit ke repo ini. Nilai token mobile diambil dari `apps/web/src/index.css` — tempat 41 token yang sama sudah diwujudkan dan diverifikasi saat Track 1 — sehingga web dan mobile tidak mungkin berbeda. Seluruh file di `apps/mobile/lib/` yang mengatur kontrak API dan autentikasi tidak diubah, dan semua fase bersifat **Pure-JS (tanpa rebuild APK)**.

- [x] **M1 — Fondasi Token Tema, Font, Ikon & Primitif UI**:
  - `constants/theme.ts`: 27 warna Light + 27 Dark, 6 radius, 8 spacing, 5 skala tipografi, 4 level elevasi, plus token `onSolid` (tinta tombol solid, selalu putih karena `inverse` menjadi gelap di Dark Mode). Modul ini tidak mengimpor `react-native` sehingga resolver temanya bisa diuji sebagai logika murni di Node.
  - `lib/theme-context.tsx`: `ThemeProvider`/`useTheme()` mode `light`/`dark`/`system`, preferensi disimpan di SecureStore dalam `try/catch`.
  - `constants/Colors.ts` kini diturunkan dari `theme.ts` agar komponen sisa template Expo tidak memakai warna berbeda.
  - `components/ui/`: `BentoCard` (8 varian), `PillButton` (5 varian, target sentuh 44px), `DriveBadge` (label dipakai ulang dari `drive-status.ts`), `WeeklyDateStrip`.
  - `lib/date.ts`: `getCurrentWeekDates` & `calculateLogStreak` diport dari helper web agar streak dihitung identik di kedua platform.
  - Font `Poppins` 600/700 + `Inter` 400/500/600/700 via `useFonts()` (`@expo-google-fonts/*`, murni JS).
- [x] **M2 — Floating Dark Pill Dock, Header Personal & Login**:
  - `components/navigation/floating-dock.tsx` mengganti tab bar lewat prop `tabBar`: pill gelap melayang, kapsul terang pada tab aktif, target sentuh 52px, `accessibilityRole="tab"` + state `selected`, jarak bawah dari safe-area inset.
  - **Temuan teknis:** Expo Router 58 di proyek ini tidak memakai `@react-navigation`; `BottomTabBarProps`-nya adalah `{ state, descriptors, emitter, navigateToTab, insets }`. Dock meniru `BottomTabBar` bawaan: emit `tabPress` lewat `emitter` dulu, baru `navigateToTab`.
  - Tab keempat `stats` didaftarkan, `components/ui/personal-header.tsx` dibuat, dan `(auth)/login.tsx` diredesign ke Frame `01` (hero periwinkle, 2 mini bento, tombol dark pill, box emerald izin `drive.file`) tanpa menyentuh logika Google Sign-In.
  - `lib/initials.ts` memisahkan `getInitials`/`getFirstName` sebagai helper murni agar bisa diuji (vitest mobile tidak punya renderer React Native).
- [x] **M3 — Home Bento, Daftar Logbook & Statistik Bulanan**:
  - Beranda: header personal, weekly date strip, hero yang berubah emerald saat hari ini sudah terisi, 3 KPI pastel asimetris (bulan ini, total, streak), chip amber hari kerja kosong.
  - Daftar: date pill pastel bergantian, kolom pencarian pill, dan chip filter rentang tanggal. Menekan hari terisi di strip Beranda mengarah ke sini dengan params `from`/`to`; tanggal tidak valid di params diabaikan agar query rusak tidak pernah dikirim ke API.
  - Statistik: navigasi bulan (bulan mendatang dinonaktifkan), 4 KPI, grid kalender (hari terisi emerald, hari kerja terlewat amber) + legenda, dan chip untuk melengkapi yang terlewat. Angka tetap dari `GET /logs/stats`.
  - `lib/month.ts` (`shiftLocalMonthString`, `isValidMonthString`) memakai aritmetika indeks bulan, bukan `Date`, sehingga bebas kasus zona waktu dan tanggal 31.
  - Ketiga layar menyisakan bottom scroll clearance 104px agar Floating Dock tidak menutupi kartu terakhir.
- [x] **M4 — Form, Detail + Galeri/Upload/Lightbox & Pengaturan**:
  - Form: pintasan tanggal pill dengan state aktif, stepper chevron, counter karakter yang menguning dekat batas dan memerah bila lewat. Validasi, penanganan `409 LOG_DATE_CONFLICT`, dan guard unsaved changes tidak berubah.
  - Detail: header sky + pill kuota, kartu deskripsi `selectable`, galeri dengan hapus per thumbnail, baris unggah dengan progress bar + live region `polite`, dan **lightbox kini punya thumbnail strip** sehingga foto mana pun bisa dituju langsung (sebelumnya hanya sebelumnya/berikutnya).
  - Akun: profil hero periwinkle, kartu Drive, Danger Zone ketik `"HAPUS"` persis, dan **switcher tema 3-mode sebagai `radiogroup`** — pertama kali mobile bisa berganti tema, menyusul W6 di web.
  - `components/ui/screen-state.tsx` menyatukan state memuat/tidak ditemukan/gagal yang sebelumnya ditulis dua kali dengan gaya berbeda di layar detail dan ubah.
  - Audit akhir: sisa warna hardcoded di `apps/mobile` hanya putih di lightbox (di atas latar hampir hitam, sudah diberi komentar sebagai keputusan sadar) dan layar sisa template Expo (`modal`, `+not-found`, `+html`).
- [x] Verifikasi otomatis seluruh fase: `pnpm lint`, `pnpm build`, `pnpm test` (**383 test lolos**: 180 api, 107 web, 83 mobile, 12 shared) dan **Metro berhasil membundel Android** (± 8,2 MB) di setiap fase.
- [x] **Verifikasi di perangkat Android fisik (6 Desember 2026, oleh pemilik proyek):** seluruh **Track 2 Mobile (Integrasi Design System FigCraft M1–M4)** dan alur **M8-7** (banner & rekoneksi Drive, logout, Danger Zone `"HAPUS"`) dicek langsung di HP pada `origin/main`. Hasil: tampilan sesuai desain FigCraft, berjalan normal, dan aman. Rencana membangun ulang / menimpa Track 2 **dibatalkan**; tidak ada perubahan kode di `apps/mobile`, `apps/web`, `apps/api`, maupun `packages/shared`. Gerbang verifikasi HP fisik **tertutup**.
- [x] Pembersihan: branch cadangan `backup/m1-atomic-before-rebase` dihapus (lokal & remote `origin`).
- **Aturan sesi:** dilarang `adb exec-out screencap -p > file.png` di Windows PowerShell (operator `>` merusak biner PNG menjadi UTF-16 dan memicu `400 invalid_request_error` pada API). Bila perlu tangkapan layar, pakai `adb shell screencap -p /sdcard/screen.png` lalu `adb pull`, atau minta pemilik mengecek langsung di layar HP.

### Export Rekap Logbook Bulanan — Fase E1 Backend (6 Desember 2026)

Fitur lokal jalur cepat: **tanpa perubahan `schema.prisma`** (kolom `Jam` memakai `createdAt`), tanpa menyentuh `apps/web` maupun `apps/mobile`.

- [x] **`packages/shared`**: `EXPORT_FORMATS`, `DEFAULT_EXPORT_TIMEZONE`, `EXPORT_CONTENT_TYPES`, dan `exportLogsQuerySchema` (`month` `YYYY-MM` dibagi dengan `logStatsQuerySchema`; `format` `pdf|docx`; `tz` nama IANA divalidasi `Intl.DateTimeFormat`, default `Asia/Jakarta`, offset seperti `+07:00` ditolak) + 5 test.
- [x] **`GET /api/v1/logs/export?month=&format=&tz=`** (`apps/api/src/exports/`): `export-formatter.ts` (fungsi murni: nama bulan/hari Indonesia UTC-safe, jam lokal `HH:mm` via `Intl` `hourCycle: 'h23'`, label foto, pembersihan karakter kontrol), `pdf-export.service.ts` (`pdfkit`), `docx-export.service.ts` (`docx`), `exports.service.ts` (query Prisma ter-scope `userId`, `orderBy date asc`, `_count attachments`), `exports.controller.ts` (Swagger lengkap, `Cache-Control: no-store`, `nosniff`), `exports.module.ts`. Helper `getMonthDateRange` ditambahkan ke `common/date.ts`.
- [x] **Keputusan bulan kosong:** `200` berisi dokumen dengan satu baris *"Belum ada catatan logbook pada bulan ini."* (bukan `404`) — endpoint koleksi, konsisten dengan `GET /logs` dan `GET /logs/stats`.
- [x] **PDF**: A4, tinggi baris dinamis, header tabel diulang di tiap halaman, footer `Halaman X dari Y`, dan baris yang lebih tinggi dari satu halaman (deskripsi 5.000 karakter) dipecah lintas halaman (`(lanjutan)`). **DOCX**: header tabel diulang oleh Word (`tblHeader`), tiap `\n` menjadi paragraf, footer field `PAGE`/`NUMPAGES`. Keduanya murni JS: tidak ada Puppeteer/Chromium/biner, `Dockerfile` tidak berubah.
- [x] `ExportsModule` **harus** didaftarkan sebelum `LogsModule` di `app.module.ts` agar `/logs/export` tidak tertangkap `GET /logs/:id` (`ParseUUIDPipe`); komentar penjaga ada di kode dan jalur `200` e2e akan gagal bila urutan tertukar.
- [x] `buildExportFileName` dipindah ke `packages/shared` (`src/export.ts`) agar Web & Mobile di E2/E3 memakai nama berkas yang sama; CORS `exposedHeaders: ['Content-Disposition']` ditambahkan di `apps/api/src/main.ts`. Pembungkus Promise PDF memasang listener `error` (`reject`), dengan test bahwa kegagalan generator me-reject, bukan menggantung.
- [x] Verifikasi: `pnpm lint` (0 warning, 0 error), `pnpm build`, `pnpm test` (**419 test lolos**: 18 shared, 83 mobile, 211 api, 107 web), `pnpm --filter api test:e2e` (**68 test lolos**, termasuk 8 test baru: 401, 400 `month`/`format`/`tz`, 200 PDF & DOCX dengan header + magic bytes, bulan kosong, isolasi lintas user). **Smoke test `node dist/main.js`** (server produksi sungguhan + JWT HS256 + Postgres uji lokal): `GET /logs/export` PDF & DOCX membalas `200` dengan `Content-Type`, `Content-Disposition`, `Cache-Control: no-store`, `nosniff`, `Access-Control-Expose-Headers: Content-Disposition`, serta magic bytes `%PDF-` dan `PK`.
- **Keputusan pemilik:** font PDF tetap Helvetica bawaan (tanpa aset `.ttf`); label kolom tetap `Jam` tanpa catatan kaki di dokumen (makna didokumentasikan di `docs/04-api-spec.md`).
- **Batasan yang diketahui:** (1) PDF memakai font standar Helvetica (Latin/WinAnsi) — emoji atau aksara non-Latin tidak tercetak benar, tetapi tidak membuat generator gagal; upgrade: sematkan font TTF. (2) Kolom `Jam` adalah waktu entri **dibuat**, bukan waktu kegiatan. (3) Menunggu review visual berkas PDF & DOCX oleh pemilik sebelum Fase E2; uji otomatis hanya memeriksa struktur.

### Perbaikan temuan visual HP fisik (6 Desember 2026)

- [x] **Kartu Riwayat Logbook kosong (bug kontrak API, memengaruhi web & mobile):** tipe `LogListItem` di `@daydone/shared` mendeklarasikan `descriptionSnippet` dan `firstAttachmentThumbnailUrl`, tetapi `toLogListItemResponse` tidak pernah mengirimnya (hanya `description` dan `attachments[0].url`) — sejak `a3c6772`. Akibatnya cuplikan tidak tampil dan thumbnail tidak pernah dirender. Test web tidak menangkapnya karena mock memakai bentuk data yang keliru. Perbaikan aditif di `apps/api/src/logs/logs.mapper.ts` (cuplikan 200 karakter + `…`, thumbnail = URL lampiran pertama atau `null`) + test mapper & e2e + `docs/04-api-spec.md`. API lokal perlu di-restart agar field baru terkirim; client web & mobile tidak perlu perubahan pembacaan data.
- [x] **Mobile `app/(tabs)/logs.tsx`:** kartu diekstrak menjadi `LogHistoryCard` (state `failedUrl` per kartu: tanpa infinite retry dan otomatis pulih bila signed URL baru datang), cuplikan 2 baris berwarna `primary`, thumbnail 72px dengan fallback ikon di latar `surfaceSubtle` serta lencana `+N`. Semua warna dari token tema (Light & Dark).
- [x] **StatusBar Android:** `<StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />` (`expo-status-bar`) di `RootLayoutNavigation` mengikuti tema aktif. Android edge-to-edge mengabaikan `backgroundColor` StatusBar, jadi latarnya tetap `canvas` dari layar.
- [x] **Label hari 3 huruf:** `WEEKDAY_SHORT_LABELS` (`Sen Sel Rab Kam Jum Sab Min`) di `apps/mobile/lib/date.ts` menggantikan dua salinan inisial 1 huruf di `WeeklyDateStrip` dan kalender Statistik (+ 2 test).
- [x] Verifikasi: `pnpm lint` (0/0), `pnpm build`, `pnpm test` (**426 test lolos**: 18 shared, 85 mobile, 216 api, 107 web), `pnpm --filter api test:e2e` (**69 test lolos**). Pure-JS, tanpa rebuild APK.
- [ ] Menunggu cek visual pemilik di HP fisik (kartu Riwayat Light/Dark, StatusBar, label hari) dan review berkas stress-test E1 (`%TEMP%\daydone-stress-2026-11.pdf` / `.docx`).

### Export Rekap Logbook — Fase E2 Web (6 Desember 2026)

Hanya `apps/web` (+ `docs/progress.md`); **0 dependensi baru**; `apps/api`, `apps/mobile`, `packages/shared`, `uiux/` tidak disentuh.

- [x] **`apps/web/src/api/client.ts`:** logika request + 401 single-flight refresh diekstrak menjadi `apiFetchResponse(path, options): Promise<Response>` (mengembalikan `Response` mentah 2xx, `ApiError` untuk non-2xx); `apiFetch` kini pembungkus tipis yang mem-parse JSON. Perilaku `apiFetch` tidak berubah (14 test `client.spec.ts` tetap lolos); unduhan biner memakai jalur refresh yang sama persis tanpa menyalin logika 401.
- [x] **`apps/web/src/api/exports.ts`:** `downloadMonthlyExport(month, format)` → `GET /logs/export?month&format&tz`, `tz` dari `Intl.DateTimeFormat().resolvedOptions().timeZone` (`getExportTimeZone`, fallback `DEFAULT_EXPORT_TIMEZONE`); nama berkas dari `Content-Disposition` (`parseContentDispositionFileName`: `filename*` UTF-8 > `filename`, komponen path dibuang) dengan fallback `buildExportFileName`; unduhan lewat anchor sementara dan `URL.revokeObjectURL` selalu dipanggil di `finally` (ditunda satu tick agar unduhan tidak dibatalkan browser). 12 test (`exports.spec.ts` + `exports-helpers.spec.ts`): sukses PDF/DOCX, fallback nama berkas, 401 → refresh → retry, refresh gagal (`SESSION_EXPIRED`), 400 → `ApiError`, `click()` melempar error, path traversal, fallback zona waktu.
- [x] **`apps/web/src/lib/date.ts`:** `shiftLocalMonthString` (aritmetika indeks bulan, bebas zona waktu/tanggal 31) dan `formatMonthYearIndonesian` + 3 test.
- [x] **`components/dashboard/monthly-export-card.tsx`:** kartu "Ekspor Rekap Bulanan" di Dashboard (di bawah `MonthStatsCard`): stepper `← Bulan Tahun →` (mundur bebas, `→` nonaktif di bulan lokal berjalan), tombol pill **Unduh PDF** (`dark`) dan **Unduh DOCX** (`secondary`) dari primitif `Button`/`Card`; 100% token FigCraft. Guard: `isExportingRef` (klik ganda sinkron) + state `exportingFormat` yang menonaktifkan seluruh kontrol dan menampilkan spinner "Menyiapkan PDF...", `aria-busy`, `isMountedRef` (tanpa `setState` setelah unmount), error `role="alert"` yang dapat ditutup dan otomatis hilang saat ganti bulan/unduhan baru, pesan jaringan berbahasa Indonesia. 8 component test (`monthly-export-card.spec.tsx` + `.guards.spec.tsx`) + 1 assertion di `dashboard-page.spec.tsx`; 0 warning `act(...)`.
- [x] Verifikasi: `pnpm lint` (0 warning, 0 error), `pnpm build` (chunk utama web **379,19 kB**, naik 5,8 kB dari 373,42 kB, tetap < 500 kB), `pnpm test` (**449 test lolos**: 18 shared, 85 mobile, 216 api, 130 web).
- [ ] Menunggu cek visual pemilik di browser (tata letak kartu Light & Dark, unduhan PDF & DOCX bulan November 2026) sebelum Fase E3.

### Export Rekap Logbook — Fase E3 Mobile (6 Desember 2026)

Hanya `apps/mobile` (+ `docs/progress.md`; `pnpm-lock.yaml` ikut berubah karena dependensi); `apps/api`, `apps/web`, `packages/shared`, `uiux/` tidak disentuh. `./plugins/with-android-cmake` dan pengecualian `react-native-reanimated`/`react-native-gesture-handler` di `react-native.config.js` **tidak diubah**. `expo prebuild` dan build Android **tidak dijalankan**.

- [x] **Dependensi native:** `expo-file-system@~58.0.16` dan `expo-sharing@~58.0.24` (via `expo install`, SDK 58; Expo/React tidak dinaikkan). `expo install` juga menambah plugin `"expo-sharing"` ke `app.json`. Catatan: `expo-file-system` yang sebelumnya terkunci di lockfile sebagai transitif `expo` (58.0.13) kini 58.0.16 — satu versi dipakai bersama; `expo install --check` melaporkan 4 paket lain tertinggal patch (`expo`, `expo-router`, `expo-splash-screen`, `expo-web-browser`), tidak terkait E3 dan sengaja tidak disentuh.
- [x] **`lib/api-client.ts`:** logika request + 401 single-flight refresh diekstrak menjadi `apiFetchResponse(path, options): Promise<Response>`; `apiFetch` kini pembungkus tipis yang mem-parse JSON (perilaku dan kontrak tidak berubah; `api-client.spec.ts` & `attachments-api.spec.ts` tetap lolos).
- [x] **`lib/exports-api.ts`:** `exportMonthlyLogs({ month, format })`: cek `Sharing.isAvailableAsync()` lebih dulu → `GET /logs/export?month&format&tz` lewat `apiFetchResponse` (token memori, refresh + retry 401 sekali, `ApiError` berbahasa Indonesia) → `res.arrayBuffer()` → tulis ke `Paths.cache` dengan nama `buildExportFileName` (API `File` baru SDK 58; fungsi legacy root melempar error runtime) → `Sharing.shareAsync(uri, { mimeType: EXPORT_CONTENT_TYPES[format], dialogTitle, UTI })`. **Keputusan:** memakai `fetch` lalu menulis berkas hanya setelah respons 2xx, bukan `File.downloadFileAsync`, karena unduhan native di Android melempar `UnableToDownloadException` tanpa membaca body non-2xx (pesan error JSON hilang & logika 401 harus disalin). Akibatnya saat error tidak ada berkas sisa; penulisan yang gagal tetap menghapus berkas. Berkas cache sengaja tidak dihapus setelah share sheet (ditimpa pada ekspor berikutnya; tanda `ponytail:` di kode). `getExportTimeZone` fallback `DEFAULT_EXPORT_TIMEZONE`. 12 test (`exports-api.spec.ts`): URL & fallback `tz`, sukses PDF/DOCX + `shareAsync` (mime/UTI/nama), 401 → refresh → retry, refresh gagal, 400/500 JSON, Sharing tidak tersedia, gagal menulis, menimpa berkas lama.
- [x] **UI Tab Statistik:** `components/monthly-export-card.tsx` (+ `export-error-banner.tsx`) dipasang setelah kartu kalender di `app/(tabs)/stats.tsx`, menerima prop `month` dari state layar (tanpa pemilih bulan ganda): label "Rekap tabel logbook bulan <Bulan Tahun>", dua `PillButton` sejajar **Ekspor PDF** / **Ekspor DOCX** (target sentuh 44). Guard: `isExportingRef` (ketuk ganda sinkron) + `exportingFormat` yang menonaktifkan kedua tombol dengan label "Menyiapkan PDF/DOCX...", `isMountedRef`, `monthRef` (error ekspor bulan lama tidak muncul setelah ganti bulan), error inline `accessibilityRole="alert"` yang dapat ditutup dan otomatis bersih saat ganti bulan. 100% token tema (0 hex). `paddingBottom: DOCK_SCROLL_CLEARANCE` layar tidak berubah.
- [x] Verifikasi: `pnpm lint` (0/0), `pnpm build`, `pnpm test` (**461 test lolos**: 18 shared, 97 mobile, 216 api, 130 web), dan **Metro berhasil membundel Android** (1.492 modul) dengan kedua modul ter-resolve.
- [ ] **Menunggu rebuild APK + uji HP fisik oleh pemilik.** APK lama **akan crash di tab Statistik** (`Cannot find native module 'ExpoSharing'`/`ExpoFileSystem`) sampai di-rebuild. Kartu UI tidak punya test komponen (vitest mobile tanpa renderer React Native) — logikanya ada di `exports-api.ts` yang teruji; perilaku layar baru terverifikasi hanya di HP.

### Track T — Fase T1: Custom Tags, Auto-Tagging & Dummy Text Seeder (7 Desember 2026)

Hanya `packages/shared` + `apps/api` (+ docs). `apps/web` dan `apps/mobile` **tidak disentuh**; build keduanya tetap lolos walau tipe `Log`/`LogListItem` kini punya `tags` (tidak ada literal objek bertipe itu di kode web/mobile).

- [x] **`packages/shared`:** konstanta `TAG_COLORS` (`periwinkle|amber|sky|lilac|emerald`), `MAX_TAGS_PER_USER=30`, `MAX_TAGS_PER_LOG=5`, `MAX_TAG_NAME_LENGTH=30`, `MAX_KEYWORDS_PER_TAG=15`; `ErrorCode` `TAG_NAME_CONFLICT`/`TAG_LIMIT_REACHED`/`TAG_NOT_FOUND` + pesan Indonesia; skema `createTagSchema`/`updateTagSchema` (nama harus memuat huruf/angka, keywords dinormalkan); tipe `TagSummary`/`TagItem` + `tags` pada `Log`/`LogListItem`; skema log diperluas (`tagIds`, `autoTag`, query `tagId`; `autoTag` + `tagIds` berisi ditolak). `normalizeTagSlug` dan `matchAutoTags` murni & deterministik: hashtag `#slug`/`#Fix_Bug`/`#fixbug` diprioritaskan, nama tag + keywords dicocokkan dengan **batas kata Unicode** (`fix` ≠ `prefix`/`fixing`), tanpa peka huruf besar/kecil & diakritik, deduplikasi, batas `maxTags`. +30 test (total 47).
- [x] **Prisma + migrasi `20261207085609_add_tags`:** model `Tag` (`@@unique([userId, slug])`, `color` String divalidasi Zod, bukan enum DB — tanda `ponytail:`) dan pivot `LogEntryTag` (`@@id([logEntryId, tagId])`, cascade di kedua sisi, `@@index([tagId])`); migrasi sekaligus `ENABLE ROW LEVEL SECURITY` (tanpa policy) pada `tags` dan `log_entry_tags`. Diterapkan ke Postgres test lokal (`localhost:5433`), RLS terverifikasi `relrowsecurity = t`, `prisma generate` sukses. **Belum diterapkan ke Supabase** (lihat perintah di bawah).
- [x] **`TagsModule`:** `GET/POST /tags`, `PATCH/DELETE /tags/:id` (Swagger lengkap). `POST` memakai `$transaction` + `SELECT ... FOR UPDATE` pada baris user agar request paralel tidak menembus 30 tag; slug duplikat (P2002) → `409 TAG_NAME_CONFLICT`; update/hapus ter-scope `{ id, userId }` → `404 TAG_NOT_FOUND`; hapus tag tidak menghapus logbook. `assertOwnedTagIds` (anti-IDOR) dan `findAutoTagIds` dipakai `LogsService`.
- [x] **Integrasi `LogsModule`:** `POST /logs` auto-tag bila `tagIds` tidak dikirim (`[]` = tanpa tag, berisi = divalidasi milik user), relasi disimpan atomik via nested create; `PATCH /logs/:id` dalam satu `$transaction` (`tagIds` ganti, `[]` kosongkan, `autoTag` hitung ulang, tak ada keduanya = pertahankan); `GET /logs?tagId=` kombinatif dengan `search`/`from`/`to`/paginasi; `tags: TagSummary[]` (urut nama) pada mapper log tunggal & daftar; P2003 (tag terhapus di sela) → `404 TAG_NOT_FOUND`.
- [x] **Seeder `prisma/seed-dummy-logs.ts`** (`pnpm --filter api seed:dummy -- --email=<email> [--months=2026-09,2026-10,2026-11] [--dry-run]`): `prisma/seed.ts` lama tidak disentuh. Non-destruktif & idempotent (tanggal terisi dan tanggal masa depan dilewati, tag starter di-`upsert` tanpa menimpa, batas 30 tag dihormati, 0 lampiran/0 Drive), menolak `NODE_ENV=production`, mencetak host DB tujuan. 5 tag starter (Fix Bug, Feature, Meeting, Review, Docs) dengan kata kunci Indonesia/Inggris; deskripsi 2–3 kalimat deterministik per tanggal; `createdAt` 09:00–17:30 WIB; tag dipasang lewat `matchAutoTags`. Logika dipisah menjadi helper murni (`dummy-logs.ts`, `seed-dummy-logs.plan.ts`) yang teruji (22 test).
- [x] **Bukti seeder di Postgres test lokal** (user dev-a dengan 10 logbook November pra-ada): `--dry-run` → DB tidak berubah; **run 1** → 58 logbook baru + 5 tag + 156 relasi, **0 lampiran**; **run 2** → "0 logbook dibuat, 0 tag baru", jumlah baris sama persis; hash id+isi 10 logbook pra-ada **identik sebelum/sesudah** (tidak ditimpa); jam WIB 09:15–17:28; 58/58 dummy bertag; user dev-b tidak tersentuh. Data uji dibersihkan setelahnya.
- [x] Temuan selama pengujian: 1 dari 65 deskripsi dummy awal tidak memicu tag apa pun (template tanpa kata kunci); template diperbaiki dan ditegakkan test ("setiap deskripsi dummy mendapat 1–5 tag dan kelima tag terpakai").
- [x] Verifikasi: `pnpm lint` (0 warning, 0 error), `pnpm build` (4 paket), `pnpm test` (**547 test lolos**: 47 shared, 97 mobile, 273 api, 130 web), `pnpm --filter api test:e2e` (**96 test lolos**, 27 baru: CRUD + batas 30 tag, auto-tag, PATCH, filter `tagId`, hapus tag tanpa hapus log, isolasi lintas user).
- [x] **Migrasi `add_tags` ke Supabase dan `seed:dummy` pada akun pemilik sudah dijalankan oleh pemilik proyek** (dikonfirmasi 7 Desember 2026).

### Track T — Fase T2: Custom Tags, Ruang Koleksi & Auto-Tagging di Web (`apps/web`, 7 Desember 2026)

Hanya `apps/web` (+ `docs/progress.md`), **0 dependensi baru**; `apps/api`, `apps/mobile`, `packages/shared`, `uiux/` tidak disentuh.

- [x] **Data layer:** `api/tags.ts` (`useTags` mendukung `{ enabled }`, `useCreateTag`, `useUpdateTag`, `useDeleteTag`; setiap mutasi menginvalidasi `['tags']` **dan** `['logs']`) + 5 test; `api/logs.ts` (`useLogsList` mendukung `tagId` pada query string dan `queryKey`; `useCreateLog`/`useUpdateLog` meneruskan `tagIds`/`autoTag`) + 5 test.
- [x] **Komponen tag (`components/tags/`):**
  - `TagBadge`: 5 `TAG_COLORS` dipetakan ke token FigCraft tanpa mengubah `index.css` (`emerald` memakai `success-bg`/`success-ink`; kontras terhitung WCAG AA ≥ 6,38:1 di Light & Dark); `<span>` bila tanpa `to`, `<Link>` bila dengan `to`. 11 test.
  - `TagFormModal` (+ sub-file `tag-form-modal-view`, `tag-form-fields`, `tag-color-picker`, `tag-form-utils`): validasi `createTagSchema`/`updateTagSchema`, penghitung nama `X/30` & kata kunci `X/15`, pratinjau ternormalisasi, radiogroup 5 warna, fokus awal di input nama + focus trap `Tab`/`Shift+Tab` + `Escape`, anti double-submit, error inline `role="alert"` (`409 TAG_NAME_CONFLICT` di field nama + `aria-invalid`, `409 TAG_LIMIT_REACHED` di atas form). 15 test.
  - `TagPicker` (+ `tag-picker-chip`, `tag-picker-logic`): mode `auto` (buat) memakai `matchAutoTags` real-time (tanpa debounce) + `dismissedIds` agar uncheck user tidak tercentang ulang saat lanjut mengetik, tombol **Deteksi Ulang**; mode `manual` (ubah) memuat tag lama tanpa menimpa, tombol **Deteksi Otomatis** menerapkan hasil `matchAutoTags` secara sadar; batas 5/5 menonaktifkan chip lain dengan keterangan. 16 test.
- [x] **Navigasi & halaman khusus tag:** rute `/tags` & `/tags/:id` di `App.tsx`, menu **Tag & Kategori** di sidebar & mobile drawer (`AppLayout`, aktif di `/tags` & `/tags/:id`) + 5 test.
  - `TagsPage` (`/tags`): grid kartu Soft Pastel Bento (pola stretched link tanpa elemen interaktif bersarang), indikator kuota `X / 30` (tombol nonaktif saat penuh), modal buat/ubah, hapus lewat `ConfirmModal` menegaskan *"Menghapus tag tidak menghapus logbook"*, state loading/error/kosong. 10 test.
  - `TagDetailPage` (`/tags/:id`): header berwarna pastel tag, `logCount`, daftar kata kunci, tombol **+ Tulis Logbook** ke `/logs/new?tagId=<id>`, `LogFilterBar` (`showTagFilter={false}`), daftar `LogCard` + `Pagination` tersinkron `useSearchParams`, `NotFoundState` bila tag tidak ada. 9 test.
- [x] **Integrasi halaman logbook:** `LogCard` (maks. 3 `TagBadge` non-tautan + `+N`, tahan data lama tanpa `tags`), `LogFilterBar` (`<select>` filter tag, reset `page=1`, ikut dibersihkan tombol Reset) & `DashboardPage` (?`tagId`) + 6 test; `LogDetailPage` (badge tag tautan ke `/tags/:id`) + 4 test; `LogFormPage` (`TagPicker`, pre-select `?tagId=` hanya bila milik user tanpa membuat form langsung kotor — `defaultTagIdsRef` diset saat render agar lebih dulu dari efek anak — submit selalu kirim `tagIds` eksplisit, mode edit dilindungi `initializedLogIdRef` terhadap refetch detail, perubahan tag memicu `isDirty`/`useBlocker`/`beforeunload`) + 9 test baru & 1 penyesuaian test double-submit lama.
- [x] **Audit & verifikasi:** 0 warna hardcoded legacy, 0 hex, 0 `dangerouslySetInnerHTML`, 0 `<a>` bersarang, 0 `localStorage` baru. `pnpm lint` (0/0), `pnpm build` (chunk utama Vite **407,41 kB** < 500 kB, naik 28 kB dari 379 kB), `pnpm test` (**642 test lolos**: 47 shared, 97 mobile, 273 api, 225 web — +95 test web baru, 0 warning `act(...)`).
- [x] **Uji visual Light & Dark Mode Fase T2 di `http://localhost:5173` sudah diverifikasi oleh pemilik proyek** (8 Desember 2026). Gerbang menuju Fase T3 terbuka.

### Track T — Fase T3: Custom Tags, Ruang Koleksi & Auto-Tagging di Mobile (`apps/mobile`, 8 Desember 2026)

Hanya `apps/mobile` (+ `AGENTS.md`, `docs/progress.md`). **0 dependensi baru**, `package.json`/`app.json`/`android/`/plugin tidak disentuh, `expo prebuild` tidak dijalankan: **Pure-JS, tidak perlu rebuild APK** (cukup Metro reload `r`). `apps/api`, `apps/web`, `packages/shared`, `uiux/` tidak disentuh.

- [x] **Data layer (commit awal sesi sebelumnya):** `lib/tags-api.ts` (`useTags`, `useCreateTag`, `useUpdateTag`, `useDeleteTag`; mutasi menginvalidasi `['tags']` dan `['logs']`) dan `lib/logs-api.ts` (`tagId` pada `useLogsList`, `tagIds` pada payload).
- [x] **Helper murni di `lib/` (tanpa `react-native`, teruji di Node):** `tag-colors.ts` (5 `TAG_COLORS` ke `ThemeColors`; `emerald` memakai `successBg`/`successInk`; kontras WCAG AA ≥ 4,5:1 ditegakkan test untuk 5 warna × 2 tema), `tag-form-logic.ts` (kata kunci dipisah koma, validasi `createTagSchema`/`updateTagSchema`, pemetaan `409 TAG_NAME_CONFLICT`/`TAG_LIMIT_REACHED`), `tag-picker-logic.ts` (reducer mode `auto` dengan `dismissedIds` + *Deteksi Ulang*, mode `manual` + *Deteksi Otomatis*, batas `MAX_TAGS_PER_LOG = 5`, `resolvePreselectedTagIds`, `sameIdSet`). Total test mobile kini **131** (sebelum Fase T3: 97).
- [x] **Komponen (`components/tags/`):** `TagBadge` (statis `View` / interaktif `Pressable`), `TagFormModal` + `TagFormFields` + `TagColorPicker` (modal layar penuh berlatar `canvas`, counter `X/30` & `X/15`, pratinjau kata kunci, radiogroup warna, error inline `role="alert"`, anti double-submit `isSubmittingRef`, `isMountedRef`), `TagPicker` (chip `minHeight: 44`, badge `otomatis`, chip lain nonaktif saat 5/5), `TagCollectionCard`, `TagDetailHeader`, `TagFilterStrip`. Kartu riwayat diekstrak menjadi `components/log-history-card.tsx` (dipakai tab Logbook dan koleksi tag) dan kini memuat maks. 3 `TagBadge` + `+N`.
- [x] **Layar & rute:** `app/tags/index.tsx` (kuota `X / 30`, **Buat Tag** nonaktif saat penuh, hapus via `Alert` yang menegaskan *tidak menghapus logbook*, pull-to-refresh, state memuat/error/kosong) dan `app/tags/[id].tsx` (header pastel, **Tulis Logbook** ke `/logs/new?tagId=`, pencarian debounce 300 ms, infinite scroll, state 404). Didaftarkan di `app/_layout.tsx` (*Tag & Kategori*, *Koleksi Tag*).
- [x] **Integrasi:** tab Logbook (tombol **Tag** di header + strip filter horizontal), Detail Logbook (badge tag menuju `/tags/[id]`), `LogForm` (`TagPicker`, state tag di `useReducer`, pilihan akhir *dihitung* dari state + `matchAutoTags` tanpa efek sinkronisasi, submit selalu kirim `tagIds` eksplisit termasuk `[]`), `new.tsx` (pre-select `?tagId=` hanya bila milik user; form baru dirender setelah `useTags()` selesai sehingga baseline pasti dan tidak langsung kotor), `edit.tsx` (baseline tag dibekukan saat mount sehingga refetch detail tidak menimpa perubahan tag; perubahan tag ikut mengaktifkan `usePreventRemove`).
- [x] **Keputusan desain:** (1) Floating Dock tetap 4 tab, `/tags` hanya dari header Logbook. (2) Tidak ada scrim `rgba` hardcoded: modal tag layar penuh berlatar `canvas`. (3) Di `new.tsx`, bila `useTags()` gagal, form tetap bisa dipakai tetapi menyimpan `tagIds: []` (tanpa auto-tag); ini sengaja agar pengguna tidak kehilangan kemampuan menulis logbook. (4) Rute typed Expo Router untuk daftar tag bernama `/tags/index`.
- [x] **Verifikasi:** `pnpm lint` (0 warning, 0 error, 4 paket), `pnpm build` (4 paket), `pnpm test` (**676 test lolos**: 47 shared, 131 mobile, 273 api, 225 web), bundel Metro Android sukses (Hermes `.hbc` 4,1 MB, tanpa error resolusi modul). Audit: 0 hex/`rgba` baru di diff `apps/mobile`, 0 perubahan file terlarang.
- [ ] **Menunggu uji manual di HP Android fisik oleh pemilik** (Metro reload `r`, tanpa rebuild APK). Komponen UI mobile tidak punya test komponen (Vitest tanpa renderer React Native); logikanya diuji di helper `lib/`, perilaku layar hanya terverifikasi di HP.

## Task berikutnya untuk agent

1. ~~Uji di HP fisik (menutup M8-7 & gerbang verifikasi Track 2).~~ **Selesai 6 Desember 2026** — dikonfirmasi pemilik di perangkat Android fisik.
2. **Export Rekap Logbook — penutupan E3:** ~~E2 web~~ dan kode E3 mobile **selesai 6 Desember 2026**. Sisa: pemilik me-rebuild APK (modul native `expo-file-system` + `expo-sharing`) dan menjalankan checklist uji HP fisik (ekspor November 2026 PDF & DOCX, Share Sheet, bulan kosong, Dark Mode, ketuk ganda), serta review visual berkas PDF/DOCX.
3. **Milestone M9 — Rilis & Deploy Produksi**: deploy API ke Render/Railway (M9-0), deploy Web ke Vercel (M7-11), custom domain (M9-1, sekaligus mengembalikan `COOKIE_SAMESITE` ke `lax`), lalu checklist M9-4 & M9-5.
4. **M8-7 EAS Build** (`preview` APK & `production` AAB) beserta pendaftaran SHA-1 EAS di Google Cloud.

5. **Track T Fase T3 — penutupan:** kode mobile selesai 8 Desember 2026. Sisa: pemilik menjalankan checklist uji HP fisik (Metro reload `r`, tanpa rebuild APK).

## Kredensial dan akses yang dibutuhkan dari pemilik

| Kebutuhan                                        | Untuk       | Status                                                     |
| ------------------------------------------------ | ----------- | ---------------------------------------------------------- |
| Connection string Supabase                       | M2          | Sudah diberikan (aktif & terverifikasi)                    |
| OAuth client Web (ID + secret) dari Google Cloud | M4          | Sudah diisi pemilik di `.env` lokal                        |
| Kunci rahasia JWT & Enkripsi token               | M4          | Sudah diisi pemilik di `.env` lokal                        |
| Akun Google penguji terdaftar sebagai test user  | M4–M5       | Tersedia di Google Cloud Console                           |
| Akun Render                                      | M6          | Ditunda ke M9                                              |
| Akun Vercel                                      | M7          | Ada (terlihat di bookmark)                                 |
| Akun Expo                                        | M8          | Belum dipastikan                                           |
| Android OAuth client ID + SHA-1 (debug & EAS)    | M8-2 / M8-7 | Debug SHA-1 & Android OAuth aktif; SHA-1 EAS nanti di M8-7 |

## Keputusan kecil selama pengembangan

Catat di sini keputusan yang tidak cukup besar untuk ADR (format: tanggal — keputusan — alasan).

- 2026-11-02 — Satu logbook per hari (`@@unique([userId, date])`) — kebutuhan umum logbook magang; dapat ditinjau ulang (PRD Q2).
- 2026-11-02 — Upload foto lewat API untuk MVP — lebih sederhana; API tidak di Vercel jadi tidak terkena batas body 4,5 MB.
- 2026-11-02 — Route `by-date/:date` diletakkan sebelum `:id` di `LogsController` — secara teknis NestJS dapat membedakannya karena jumlah segmen path berbeda (`/logs/by-date/:date` 2 segmen vs `/logs/:id` 1 segmen), namun urutan ini tetap dipertahankan demi keterbacaan kode dan konsistensi struktur rute.
- 2026-11-03 — RLS diaktifkan tanpa policy pada tabel (`users`, `sessions`, `log_entries`, `attachments`) — memblokir akses langsung PostgREST publik Supabase dengan anon key; Prisma tetap jalan karena terhubung sebagai role superuser/owner `postgres`.
- 2026-11-03 — Perintah seeder di Prisma 7 dikonfigurasi pada `prisma.config.ts` di bawah properti `migrations.seed` menggunakan runner `tsx prisma/seed.ts` agar import ESM `.js` terpetakan secara otomatis ke file TypeScript.
- 2026-11-03 — Penanganan P2002 untuk duplikat tanggal ditangani khusus di `LogsService` (bukan filter global biasa), sehingga API dapat mengembalikan `code: "LOG_DATE_CONFLICT"` beserta payload `"existingLogId"` yang spesifik sesuai kontrak `docs/04-api-spec.md`.
- 2026-11-03 — Batas toleransi tanggal logbook masa depan dihitung dinamis di dalam `.refine()` pada saat validasi dieksekusi (bukan konstanta tingkat modul) untuk menjamin akurasi waktu server dan toleransi zona waktu UTC + 1 hari.
- 2026-11-03 — Guard keselamatan database lokal (`db-safety-guard.ts`): seluruh skrip tes E2E dan operasi reset diproteksi keras dari eksekusi ke database non-localhost atau host Supabase untuk mencegah insiden penghapusan data produksi.
- 2026-11-03 — Deteksi pemakaian ulang refresh token (token reuse) dilakukan secara atomik menggunakan update kondisional `updateMany({ where: { id, revokedAt: null } })`. Bila `count === 0`, server langsung mencabut seluruh sesi aktif user di database untuk memitigasi pencurian sesi saat terjadi race condition.
- 2026-11-03 — Endpoint `POST /auth/logout` dijadikan `@Public()` dan diidentifikasi via refresh token (cookie atau body) agar pengguna tetap bisa logout dengan aman meskipun token akses JWT telah kedaluwarsa.
- 2026-11-03 — Enkripsi refresh token Google menggunakan format `v1.<iv>.<tag>.<ciphertext>` dengan AES-256-GCM diletakkan pada `src/common/crypto/` agar dapat digunakan bersama oleh modul Storage di M5.
- 2026-11-03 — Throttler rate limiting pada testing dinonaktifkan secara selektif via `AppThrottlerGuard.shouldSkip()` kecuali pada test khusus yang memverifikasi respon 429 (`THROTTLER_FORCE_ENABLED=true`), menjaga suite e2e tetap deterministik tanpa jeda waktu buatan.
- 2026-11-03 — Penyelarasan status response Auth ke 200 OK dan ekstraksi helper cookie `getCookieOptions()` — memastikan atribut Set-Cookie identik pada saat login dan refresh sehingga browser me-replace cookie secara bersih, serta memenuhi kontrak `docs/04-api-spec.md`.
- 2026-11-03 — Penyertaan field `error` pada `DomainException` — menyelaraskan struktur payload JSON error domain dengan format resmi HttpException NestJS dan `docs/04-api-spec.md`.
- 2026-11-03 — Pemrosesan PNG di `ImageProcessorService`: format PNG dipertahankan hanya bila gambar benar-benar memiliki piksel transparan (`!stats.isOpaque`). PNG opak (RGBA dengan 100% opacity) dikonversi ke JPEG mozjpeg kualitas 82 demi penghematan ukuran file dan kuota Google Drive.
- 2026-11-03 — Verifikasi folder Google Drive sebelum unggah: memeriksa bahwa folder aplikasi ada dan tidak berstatus trashed (`files.get` fields `id,trashed`). Bila trashed atau 404, dibuat folder baru otomatis dengan pembaruan bersyarat untuk menghindari konflik konkurensi.
- 2026-11-03 — Penyeragaman DTO `AttachmentResponse`: menghilangkan properti `createdAt` dari response `POST /logs/:id/attachments` agar bentuknya konsisten 100% dengan objek lampiran pada `GET /logs` dan `GET /logs/:id` sesuai kontrak `docs/04-api-spec.md`.
- 2026-11-04 — Kebijakan Helmet CORP cross-origin dan CSP false: memungkinkan elemen `<img>` web frontend lintas origin memuat gambar lampiran dan Swagger UI dapat menyajikan static assets tanpa hambatan.
- 2026-11-04 — Pengendalian Trust Proxy melalui `TRUST_PROXY`: Express hanya memercayai hop proxy terpercaya (misal 1 di Render) sehingga `req.ip` membaca client IP asli dan mencegah IP spoofing atau shared throttling lockout.
- 2026-11-04 — Failsafe dekripsi Google refresh token: menghindari unhandled crash 500 jika encryption key berganti atau ciphertext rusak; sistem otomatis menandai `NEEDS_RECONNECT`, menghapus token rusak, dan mengembalikan 409 `DRIVE_RECONNECT_REQUIRED`.
- 2026-11-04 — Redaksi otomatis token HMAC pada query URL logging: serializer Pino mendeteksi parameter `token` pada `/attachments/:id/content?token=...` dan menggantinya menjadi `[REDACTED]` agar secret HMAC tidak tersimpan di log server.
- 2026-11-04 — Override pnpm untuk `undici` dan `tmp`: konfigurasi `overrides` di root `package.json` dan `pnpm-workspace.yaml` mengeliminasi 8 kerentanan keamanan tingkat high pada dependensi transitif `@nestjs/mau`.
- 2026-11-05 — Deploy staging API ditunda ke M9 — kendala kartu kredit (Render) dan healthcheck gagal (Railway); pengembangan web (M7) dan mobile (M8) memakai API lokal (`http://localhost:3000`).
- 2026-11-05 — Catatan dugaan penyebab gagal di Railway untuk M9 — image produksi Docker dibuat dengan `pnpm --filter api deploy --prod` sehingga binary CLI `prisma` (`devDependencies`) kemungkinan tidak disertakan ke `/prod/api`, menyebabkan `start:prod` (`prisma migrate deploy && node dist/main.js`) gagal saat kontainer runtime menyala. Hipotesis ini belum diverifikasi; cek Deploy Logs saat mencoba deployment kembali di M9. _Koreksi 14 Nov: `prisma` ternyata ada di `dependencies`; tersangka yang lebih mungkin adalah `CMD ["pnpm", ...]` yang dijalankan sebagai user `node` dan migrasi di perintah start._
- 2026-11-05 — Akses token web hanya di memori — `localStorage` dan `sessionStorage` tidak dipakai demi memitigasi risiko pencurian token melalui celah XSS.
- 2026-11-05 — Single-flight refresh di API client web — promise refresh bersama di tingkat modul mencegah race condition dan kegagalan rotasi refresh token akibat request paralel atau React StrictMode.
- 2026-11-05 — Pemakaian Google Identity Services (GIS) `initCodeClient` langsung tanpa library wrapper — menghindari konflik peer-dependency React 19 dan menjaga integrasi popup tetap transparan serta konsisten dengan uji M4.
- 2026-11-05 — Serialisasi refresh token lintas tab dengan Web Locks API — membungkus pemanggilan `/auth/refresh` dengan `navigator.locks.request('daydone-refresh', ...)` agar refresh dari beberapa tab berjalan bergantian; tab yang menunggu secara otomatis menggunakan cookie hasil rotasi tab sebelumnya, dengan fallback graceful bila API tidak didukung browser.
- 2026-11-05 — Parameter filter logbook disimpan di URL search params (`useSearchParams`) — memastikan tombol browser Back mengembalikan state daftar yang sama persis dan memudahkan pembagian link.
- 2026-11-05 — Tanggal logbook dapat diubah pada mode edit — mematuhi US-07 dan kemampuan endpoint PATCH /logs/:id, dengan penanganan konflik 409 yang identik dengan mode buat.
- 2026-11-05 — Custom Zod resolver untuk react-hook-form — mengatasi ketidakcocokan format error internal antara Zod v4 (issues) dan @hookform/resolvers/zod v3 (errors).
- 2026-11-05 — Penyelarasan kontrak API entitas Log tunggal di web client — endpoint log tunggal (GET /logs/:id, GET /logs/by-date/:date, POST /logs, PATCH /logs/:id) mengembalikan objek Log langsung tanpa pembungkus { data: Log }, berbeda dari paginated list (GET /logs) yang memiliki wrapper { data, meta }.
- 2026-11-06 — Pessimistic Row Locking pada unggah lampiran (`SELECT ... FOR UPDATE`) — mengunci baris logbook di PostgreSQL di dalam transaksi Prisma saat insert lampiran untuk mencegah race condition unggahan paralel melebihi batas kuota 5 lampiran secara deterministik.
- 2026-11-06 — Pengunggahan foto berurutan (sequential) via XHR — mengeksekusi unggahan file dalam antrean satu demi satu untuk menjamin kestabilan koneksi, pelacakan progress akurat per file (0–100%), dan menghindari kegagalan upload paralel di browser.
- 2026-11-06 — Fail-Safe Signed URL kedaluwarsa — mengombinasikan `staleTime: 4 menit` pada TanStack Query (< masa berlaku token 5 menit) dengan handler `onError` pada elemen `<img>` yang otomatis me-refetch detail logbook sekali per ID lampiran untuk memperbarui token URL yang hangus tanpa reload halaman.
- 2026-11-06 — Validasi teks konfirmasi hapus akun ketat — mewajibkan pengguna mengetik kata `"HAPUS"` huruf kapital persis di modal dialog sebelum tombol eksekusi mutasi `DELETE /users/me` dapat diaktifkan.
- 2026-11-07 — Peningkatan UX Lightbox, Favicon & Pembersihan Memory Leak Dropzone — penambahan favicon SVG brand DayDone, listener Escape/navigasi panah global pada window untuk lightbox, fitur klik backdrop untuk menutup modal, serta pembersihan URL.revokeObjectURL otomatis pada Dropzone saat unmount.
- 2026-11-08 — Fitur Salin Catatan Cepat, Scroll-to-Top Navigasi, & Aksesibilitas WCAG di Web — tombol salin deskripsi dengan feedback 'Tersalin!' untuk mempermudah pelaporan magang, auto-scroll ke atas halaman saat pindah rute, skip link aksesibilitas ('Lewati ke konten utama'), footer informasi penyimpanan privat, dan auto-reset state error UserAvatar saat prop avatarUrl berganti.
- 2026-11-14 — Pembersihan sesi oportunistik (tanpa `@nestjs/schedule`) — menghindari dependency dan job terjadwal; baris usang dibersihkan per user saat login atau refresh.
- 2026-11-14 — Sesi lama dicabut di backend saat reconnect Drive, bukan dengan memanggil logout dari web — bila login ulang gagal, pengguna tidak ikut ter-logout.
- 2026-11-14 — Q1 diputuskan Expo dan Q2 satu entri per hari — dicatat di `docs/01-prd.md` bagian 12.
- 2026-11-14 — `/logs/stats` tidak menghitung hari kosong di server — server tidak tahu tanggal lokal pengguna; client menghitung dari `loggedDates` (aturan tanggal AGENTS #4).
- 2026-11-14 — Override `minimatch >=11.0.1` dipindah ke `pnpm-workspace.yaml` — pnpm 12 membaca overrides dari file itu; menutup advisory moderate lewat `@expo/fingerprint` (diuji: fingerprint tetap berjalan).
- 2026-11-24 — Pin CMake `3.31.6` (Ninja `1.12+`) via Expo config plugin `./plugins/with-android-cmake` dan kecualikan autolinking Android untuk `react-native-reanimated` & `react-native-gesture-handler` yang belum dipakai di `apps/mobile/react-native.config.js` — mengatasi error batas `MAX_PATH` 260 karakter Ninja `1.10.2` bawaan AGP di Windows monorepo pnpm, sekaligus mempercepat waktu kompilasi native tanpa mengubah isolasi `pnpm-workspace.yaml`.
- 2026-11-28 — Pemisahan `@theme` dan `@theme inline` dengan alias `bento-*` & `border-*` di `apps/web/src/index.css` — mendefinisikan token utama langsung di `@theme` mencegah self-referencing CSS variable cycle di Tailwind CSS v4 saat dioverride oleh `[data-theme="Dark"]`, sementara alias `--color-bento-amber`/`--color-bento-sky` menjaga skala bawaan Tailwind (`amber-50..950`, `sky-50..950`) tidak tertimpa pada halaman yang belum dimigrasi selama Fase W1–W3.
- 2026-11-28 — Drawer mobile `AppLayout` dirender sebagai sibling di luar kontainer utama yang diberi atribut `inert` saat drawer terbuka — mencegah interaksi keyboard/screen-reader bocor ke latar belakang tanpa membuat drawer sendiri ikut `inert`, serta memastikan fokus berpindah ke tombol tutup saat dibuka dan kembali ke tombol menu saat ditutup.
- 2026-12-05 — Debounce `LogFilterBar` memakai dependensi primitive `urlSearch` (bukan objek `searchParams`) dan `LogCard` memakai state `failedUrl` dibandingkan dengan `firstAttachmentThumbnailUrl` — mencegah re-arm timer pencarian saat filter/halaman lain berubah serta mencegah infinite retry thumbnail tanpa `useEffect` reset manual.
- 2026-12-05 — Object URL preview di `PhotoUploadDropzone` dilacak melalui `previewUrlsRef` (bukan `useEffect([queue])`) dan `ConfirmModal` memakai backdrop `bg-black/60` — memperbaiki bug preview foto ter-revoke prematur di setiap tick progres XHR dan mencegah backdrop berubah menjadi kabut putih pada Dark Mode saat `--color-primary` berubah ke `#F8FAFC`.
- 2026-12-05 — Sinkronisasi `allowNavigationRef`, `isSubmittingRef`, dan `initializedLogIdRef` di `LogFormPage` — mencegah race condition `useBlocker` saat redirect pasca simpan sukses, mencegah double-submit, dan mencegah refetch detail (pasca unggah/hapus foto pada mode edit) menimpa teks yang sedang diketik pengguna.
- 2026-12-05 — Penambahan chunk `'form-vendor': ['react-hook-form', 'zod']` di `apps/web/vite.config.ts` dan skrip inline anti-FOUC di `apps/web/index.html` — menjaga chunk utama Vite jauh di bawah 500 kB (`373,42 kB`) untuk efisiensi caching browser serta mencegah kedipan warna saat reload pada Dark Mode.

## Catatan untuk pemilik (hal yang perlu dipelajari dari task yang dikerjakan agent)

1. **OAuth 2.0 Authorization Code Flow di Backend (`src/auth/google/real-google-oauth.service.ts`)**:
   - Berbeda dari login biasa di mana frontend mengirim token mentah, DayDone menggunakan _authorization code flow_. Frontend hanya menerima kode otorisasi sementara dari popup Google, lalu backend menukarkannya langsung ke Google server-to-server. Dengan cara ini, `client_secret` tetap aman di server dan refresh token Google yang berumur panjang tidak pernah lewat di browser pengguna.

2. **Manajemen Sesi Opaque & Hash SHA-256 (`src/auth/sessions/sessions.service.ts`)**:
   - Refresh token sesi adalah string acak 32-byte (256-bit entropy). Server **tidak pernah menyimpan token asli di database**, melainkan hanya nilai hash SHA-256-nya (mirip dengan hashing password). Jika database bocor, penyerang tidak dapat menggunakan hash tersebut untuk membuat sesi baru.
   - Rotasi token mengimplementasikan _reuse detection_: jika ada pihak yang mencoba memakai token yang sudah terotasi (`replacedById` tidak kosong), sistem langsung mencabut seluruh sesi aktif user tersebut.

3. **Enkripsi Simetris AES-256-GCM (`src/common/crypto/encryption.service.ts`)**:
   - AES-256-GCM adalah enkripsi terotentikasi (_Authenticated Encryption with Associated Data_ / AEAD). Format `v1.<iv>.<tag>.<ciphertext>` menjamin bahwa data tidak hanya terenkripsi tetapi juga terlindungi dari modifikasi/tampering (jika ciphertext atau auth tag diubah 1 bit saja, proses dekripsi akan menolaknya).

4. **Proteksi CSRF Header & Cookie HttpOnly (`src/auth/auth.controller.ts`)**:
   - Web menyimpan refresh token di cookie `daydone_rt` dengan flag `HttpOnly` (tidak bisa dibaca oleh JavaScript jahat via XSS).
   - Untuk mencegah serangan CSRF pada endpoint sensitif (`/refresh` dan `/logout`), controller mewajibkan header kustom `X-Requested-With: daydone-web`. Browser melarang situs pihak ketiga mengirim header kustom tanpa izin preflight CORS.

5. **Penggantian Guard Global ke `JwtAuthGuard` (`src/auth/guards/jwt-auth.guard.ts`)**:
   - `DevAuthGuard` sementara kini telah digantikan oleh `JwtAuthGuard` resmi. Setiap request yang masuk ke endpoint terlindungi memverifikasi tanda tangan kriptografis JWT sekaligus memastikan status sesi di database masih aktif (`revokedAt === null`).

6. **File Interceptor & Multer Exception Filter (`src/logs/logs.controller.ts`, `src/common/filters/multer-exception.filter.ts`)**:
   - NestJS mengintegrasikan Multer melalui decorator `@UseInterceptors(FilesInterceptor('files', 5, { storage: memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }))`.
   - File foto disimpan di memori RAM sebagai `Buffer` (bukan disk fisik server), menjadikan aplikasi stateless dan siap di-deploy ke container serverless.
   - Error bawaan Multer (seperti `LIMIT_FILE_SIZE` atau `LIMIT_FILE_COUNT`) otomatis ditangkap oleh filter global `MulterExceptionFilter` dan diubah menjadi response standar DayDone (`413 FILE_TOO_LARGE` atau `409 ATTACHMENT_LIMIT_REACHED`).

7. **StreamableFile & Streaming Media (`src/attachments/attachments.controller.ts`)**:
   - Saat browser memuat gambar melalui signed URL, API tidak membaca seluruh file ke memori Node.js sebelum mengirimkannya. Sebaliknya, API menggunakan `StreamableFile(Readable)` untuk mengalirkan (_pipe_) stream biner langsung dari Google Drive ke koneksi HTTP client.
   - Header keamanan ditambahkan secara otomatis: `Cache-Control: private, max-age=300` (cache privat 5 menit) dan `X-Content-Type-Options: nosniff` (mencegah browser mengeksekusi file sebagai script).

8. **Abstraksi Storage & Token Injeksi (`src/storage/storage.interface.ts`, `src/storage/storage.module.ts`)**:
   - Menerapkan prinsip _Dependency Inversion_ (SOLID). Modul bisnis (`LogsModule` & `AttachmentsModule`) tidak memanggil library `@googleapis/drive` secara langsung, melainkan bergantung pada interface `StorageProvider` melalui token injeksi `STORAGE_PROVIDER`.
   - Hal ini memungkinkan sistem pengujian berjalan 100% deterministik dan super cepat menggunakan `InMemoryStorageProvider`, tanpa perlu koneksi internet atau akun Google Drive sungguhan.

9. **Signed URL HMAC-SHA256 Berumur Pendek (`src/attachments/signed-url.service.ts`)**:
   - Tag HTML `<img>` di browser tidak dapat mengirim header kustom `Authorization: Bearer <token>`.
   - Untuk mengamankan akses file tanpa membuat file menjadi publik, server membuat URL bertanda tangan kriptografis berumur 5 menit: `token = base64url(payload) + "." + base64url(HMAC)`.
   - Verifikasi token memvalidasi integritas HMAC menggunakan `crypto.timingSafeEqual` untuk mencegah _timing attack_, serta memastikan waktu kedaluwarsa belum lewat.

10. **Pola Kompensasi (All-or-Nothing Saga) (`src/attachments/attachments.service.ts`)**:
    - Operasi unggah melibatkan dua sistem terpisah: Google Drive dan PostgreSQL. Karena Google Drive tidak mendukung transaksi database ACID, kegagalan di tengah jalan (misal file ke-3 gagal diproses atau insert database error) ditangani dengan pola kompensasi: seluruh file yang sudah terlanjur terunggah ke Drive otomatis dipindahkan ke Trash (`storageProvider.trash()`), mencegah timbulnya file sampah yatim piatu (_orphan files_).

11. **Pembaruan Bersyarat untuk Menghindari Race Condition (`src/storage/google-drive.storage.ts`)**:
    - Saat membuat folder aplikasi pertama kali atau membuat ulang folder yang terhapus/di-trash, beberapa request paralel dapat berjalan bersamaan.
    - Masalah ini diatasi menggunakan pembaruan bersyarat Prisma: `updateMany({ where: { id: userId, driveFolderId: oldFolderId }, data: { driveFolderId: newFolderId } })`.
    - Hanya request yang memenangkan balapan yang mendapat `count === 1`. Request lain yang mendapat `count === 0` langsung memindahkan folder buatannya ke Trash dan memakai folder yang sudah tersimpan di database.

12. **Helmet & Header Keamanan Web Modern (`apps/api/src/main.ts`)**:
    - Helmet memasang header HTTP standar untuk melindungi aplikasi dari kerentanan umum (seperti MIME sniffing dengan `X-Content-Type-Options: nosniff` dan clickjacking).
    - Pengaturan `crossOriginResourcePolicy: { policy: 'cross-origin' }` krusial agar gambar yang disajikan endpoint DayDone dapat dimuat oleh tag `<img>` di browser pada origin yang berbeda (misalnya domain frontend web).
    - `contentSecurityPolicy: false` dipilih pada tingkat REST API agar aset script & style Swagger UI tidak terblokir oleh browser.

13. **Reverse Proxy Trust & Throttler Accuracy (`TRUST_PROXY`)**:
    - Di lingkungan produksi (seperti Render atau cloud hosting lain), aplikasi berjalan di balik reverse proxy / load balancer.
    - Tanpa setting `trust proxy`, Express membaca semua request seolah-olah berasal dari IP internal reverse proxy. Akibatnya, satu pengguna yang memicu rate limit dapat memblokir semua pengguna lainnya!
    - Dengan menyetel `TRUST_PROXY=1`, Express membaca header `X-Forwarded-For` secara aman dari 1 hop terpercaya, sehingga Throttler membatasi request per IP pengguna asli.

14. **Logging Terstruktur dengan Redaksi Data Sensitif (`src/config/logger.config.ts`)**:
    - `nestjs-pino` menghasilkan log berformat JSON terstruktur di production/staging dan tampilan berwarna yang mudah dibaca (`pino-pretty`) di development.
    - Setiap baris log diberi pelacak `reqId` (menggunakan header `X-Request-Id` jika ada, atau generate UUID otomatis) dan header tersebut dikirim kembali ke client untuk memudahkan troubleshooting end-to-end.
    - Redaksi otomatis (`redact.paths` dan custom serializer) menjamin data sensitif seperti password, authorization header, token sesi cookie, payload autentikasi, serta query token URL gambar disensor menjadi `[REDACTED]`.

15. **OpenAPI / Swagger Tanpa Class-Validator (`src/**/\*.controller.ts`)\*\*:
    - DayDone menggunakan Zod untuk validasi input (bukan `class-validator`).
    - Dokumentasi Swagger dibuat menggunakan decorator `@nestjs/swagger` di controller (`@ApiTags`, `@ApiOperation`, `@ApiResponse`, `@ApiBearerAuth`, `@ApiCookieAuth`) serta skema OpenAPI manual pada payload kompleks.
    - Ini menghasilkan dokumentasi interaktif di `/api/docs` dan spesifikasi JSON di `/api/docs-json` tanpa perlu mengubah arsitektur validasi Zod.

16. **Multi-stage Dockerfile dengan Isolasi `pnpm deploy` (`Dockerfile`)**:
    - Image Docker akhir hanya berukuran minimal dan bersih dari secret atau file pengembangan (`.env*`, file test, source code TypeScript mentah).
    - Menggunakan fitur `pnpm --filter api deploy --prod /prod/api` untuk menyalin hanya dependensi produksi (tanpa `devDependencies` seperti test runner atau linters).
    - Menjalankan kontainer sebagai user non-root `node` untuk mematuhi prinsip least privilege dan mengurangi risiko keamanan kontainer.

17. **Single-Flight Promise untuk Token Refresh di Frontend (`apps/web/src/api/client.ts`)**:
    - Saat browser mengirim beberapa request API bersamaan dan access token telah habis, seluruh request akan menerima status `401 Unauthorized` serentak.
    - Jika masing-masing request memanggil `/auth/refresh` sendiri-sendiri, refresh token pertama akan merotasi cookie sesi, sedangkan request kedua akan mengirim token yang baru saja hangus sehingga memicu _reuse detection_ (yang mencabut seluruh sesi pengguna di server!).
    - Pola _single-flight_: kita menyimpan variabel `refreshPromise` bersama di tingkat modul API client. Request pertama membuat promise refresh; request ke-2, ke-3, dst hanya ikut menunggu promise yang sama (`await refreshPromise`). Setelah selesai, promise di-reset ke `null` dan seluruh request diulang dengan token baru yang diperoleh.

18. **Penyimpanan Token Akses di Memori vs LocalStorage (`apps/web/src/api/client.ts`)**:
    - `localStorage` dan `sessionStorage` rentan dibaca oleh script apa pun yang dieksekusi di browser (misalnya celah XSS atau library pihak ketiga yang disusupi).
    - Dengan menyimpan access token hanya di variabel JavaScript (RAM browser), token tidak dapat diekstrak via storage inspector dan otomatis bersih saat tab browser ditutup.
    - Pemulihan sesi antar reload/buka tab baru dilakukan secara aman melalui cookie `daydone_rt` bertipe `HttpOnly`, `Path=/api/v1/auth`, dan `SameSite=Lax`. JavaScript tidak memiliki akses ke cookie ini, dan browser menyertakannya secara otomatis hanya saat memanggil rute autentikasi.

19. **Penyimpanan State Filter di URL Search Params (`apps/web/src/components/dashboard/log-filter-bar.tsx`)**:
    - Alih-alih menyimpan `search`, `from`, `to`, dan `page` hanya di React `useState`, menyimpannya di URL (`useSearchParams`) memberikan UX standar web: riwayat navigasi browser bekerja alami, tombol "Back" dari halaman detail tidak menghilangkan hasil pencarian, dan tautan halaman tertentu dapat di-bookmark atau dibagikan.

20. **Proteksi Form Kotor dengan `useBlocker` dan `beforeunload` (`apps/web/src/pages/log-form-page.tsx`)**:
    - SPA memiliki dua jenis navigasi: navigasi internal (SPA routing) dan navigasi browser (tutup tab / refresh / ketik URL baru).
    - `useBlocker` dari React Router data router memotong navigasi internal saat form berstatus `isDirty`, menampilkan modal dialog konfirmasi tanpa memicu reload halaman.
    - Event browser `window.addEventListener('beforeunload', ...)` melindungi saat pengguna tidak sengaja menutup tab atau menekan F5, sehingga draf catatan tidak hilang sia-sia.

21. **Pessimistic Row Locking pada Concurrency Database (`apps/api/src/attachments/attachments.service.ts`)**:
    - Masalah race condition terjadi bila dua request unggah foto masuk secara bersamaan untuk logbook yang sama. Tanpa proteksi, kedua request sama-sama membaca `count = 3`, keduanya menganggap kuota masih cukup (3 + 2 = 5), dan keduanya berhasil meng-insert, menghasilkan total 7 lampiran (melebihi batas maksimal 5!).
    - Dengan membungkus insert ke dalam `prisma.$transaction` dan mengeksekusi `SELECT id FROM "log_entries" WHERE id = $1 FOR UPDATE`, PostgreSQL mengunci baris logbook tersebut secara eksklusif. Request paralel kedua terpaksa menunggu sampai transaksi request pertama selesai (`COMMIT`). Saat request kedua gilirannya jalan, penghitungan `currentCount` membaca nilai terbaru yang sudah ter-update (5), sehingga request kedua langsung ditolak dengan `409 ATTACHMENT_LIMIT_REACHED`.

22. **Pelacakan Progress Unggah Multipart dengan `XMLHttpRequest` vs `fetch` (`apps/web/src/api/attachments.ts`)**:
    - Standar `fetch` browser hingga saat ini belum mendukung pemantauan upload progress stream secara luas tanpa ReadableStream Request body yang rumit dan terbatas dukungannya.
    - `XMLHttpRequest` menyediakan event `xhr.upload.onprogress` bawaan yang memberikan nilai `loaded` dan `total` secara native dan akurat. Menggabungkan `new Promise((resolve, reject) => { ... })` dengan XHR memungkinkan kita membuat fungsi async yang bersih dengan feedback visual persentase 0–100% per file.

23. **Mitigasi Signed URL Kedaluwarsa di SPA Frontend (`apps/web/src/components/attachments/photo-gallery.tsx`)**:
    - Signed URL gambar memiliki masa berlaku pendek (5 menit) demi keamanan. Jika tab logbook dibiarkan terbuka lebih dari 5 menit, gambar akan gagal dimuat atau pecah saat pengguna melihat galeri.
    - Solusi dua lapis diterapkan: pertama, `staleTime: 4 * 60 * 1000` (4 menit) pada TanStack Query memastikan saat pengguna kembali ke tab, query otomatis dianggap stale dan me-refetch URL baru sebelum masa 5 menit habis. Kedua, jika URL sempat kedaluwarsa, event `onError` pada tag `<img>` bertindak sebagai jaring pengaman (_fail-safe_) yang secara otomatis memicu `queryClient.invalidateQueries` satu kali untuk mendapatkan URL segar tanpa perlu me-reload seluruh halaman.

24. **Konfigurasi SPA Routing Vercel & Cookie Lintas Domain (`SameSite=None; Secure`)**:
    - Vercel memerlukan konfigurasi rewrite `/(.*)` ke `/index.html` via `apps/web/vercel.json` agar navigasi internal SPA (seperti `/settings` atau `/logs/:id`) tidak memicu `404 Not Found` saat dibuka langsung atau di-refresh.
    - Pada arsitektur di mana frontend web (Vercel) dan kontainer API (Railway/Render) berada pada domain apex yang berbeda, cookie sesi `daydone_rt` wajib menggunakan `SameSite=None` dan `Secure=true`. Browser modern secara ketat memblokir cookie dengan `SameSite=None` tanpa flag `Secure`. Skema validasi env di API diperketat untuk mendeteksi dan menolak kesalahan konfigurasi ini saat startup.
    - Optimasi Rollup chunk splitting (`manualChunks`) di Vite mengelompokkan `react-vendor` dan `query-vendor` ke chunk terpisah, meniadakan peringatan batas ukuran bundle (>500 kB) dan meningkatkan efisiensi cache browser di lingkungan produksi.

25. **Indikator Akumulasi Catatan & Interaksi Kartu Logbook di Dashboard (`apps/web/src/pages/dashboard-page.tsx` & `apps/web/src/components/dashboard/log-card.tsx`)**:
    - Penambahan badge visual jumlah total catatan (`{meta.total} Catatan`) pada header daftar logbook memberikan feedback instan bagi mahasiswa mengenai akumulasi progres catatan magang mereka secara keseluruhan.
    - Menambahkan atribut `aria-label` yang ramah screen reader pada seluruh tautan kartu logbook (`Buka logbook tanggal ...`) untuk memenuhi standar aksesibilitas WCAG AA serta mempertegas interaksi navigasi.

26. **Token CSS Reaktif Light/Dark di Tailwind CSS v4 (`apps/web/src/index.css` & `apps/web/src/theme/theme-context.tsx`)**:
    - Pada Tailwind CSS v4, variabel di dalam blok `@theme` otomatis menghasilkan custom property di `:root` sekaligus utility class (`bg-canvas`, `text-primary`). Karena utility merujuk ke `var(--color-canvas)`, mengubah nilai variabel di blok `[data-theme="Dark"]` langsung memperbarui tampilan seluruh komponen secara instan tanpa reload.
    - `ThemeProvider` menyimpan preferensi tema non-sensitif (`daydone_theme`) di `localStorage` di dalam blok `try/catch` agar aplikasi tetap berjalan normal pada browser mode privat atau lingkungan yang memblokir storage, sementara token autentikasi tetap terisolasi 100% di memori RAM.
- 2026-12-06 — Token tema mobile diturunkan dari `apps/web/src/index.css`, bukan `uiux/tokens/daydone-tokens.json` — direktori `uiux/` tidak ada di repo; memakai file web yang sudah terverifikasi sekaligus mencegah nilai web dan mobile berbeda.
- 2026-12-06 — Migrasi database tidak lagi ikut di perintah start kontainer (default `RUN_MIGRATIONS_ON_START=false`) — agar migrasi yang gagal tidak membuat server tidak menyala dan healthcheck platform merah tanpa petunjuk; `preDeployCommand` Render hanya untuk instance berbayar sehingga free plan menjalankan `migrate deploy` manual.
- 2026-12-06 — Preferensi tema mobile disimpan di SecureStore, bukan AsyncStorage — AsyncStorage adalah modul native baru yang akan memaksa rebuild APK, sedangkan `expo-secure-store` sudah terpasang.
- 2026-12-30 — Redesign Dark Mode lintas platform (Issue #7) di `apps/web/src/index.css` dan `apps/mobile/constants/theme.ts`:
  - Memisahkan token `actionPrimaryBg`/`actionPrimaryInk` (`#6352DF`/`#FFFFFF`), `selectedBg`/`selectedInk`/`selectedBorder` (`#241E46`/`#EDE9FE`/`#8B7CF6`), `logoBg`/`logoInk`/`logoBorder` (`#231D4B`/`#EDE9FE`/`#6352DF`), dan `dock`/`dockActive` (`#181F30`/`#241E46`) sehingga tidak ada lagi blok putih menyilaukan (`#F8FAFC`) di Dark Mode.
  - Menurunkan hero dashboard & banner profil ke permukaan deep indigo (`heroBg: #191636`, `heroBorder: #43388A`) dan mengubah permukaan bento (`periwinkle`, `amber`, `sky`, `lilac`) + status (`success`, `warning`, `danger`) menjadi tinted dark surface dengan border dan tinted ink berkontras WCAG AA (>= 4.5:1).
  - Menyatukan bahasa kalender mingguan Light & Dark lewat token `calendarToday*` + pembeda non-warna (border putus-putus, titik terisi vs berlubang, `aria-current="date"`, dan tinta `disabledInk` yang tetap terbaca) serta memperjelas elevasi kartu (`--dd-card-shadow` / border kontras) dan affordance `PhotoUploadDropzone`.
  - Paritas token web <-> mobile dan rasio kontras WCAG AA diverifikasi otomatis di `apps/web/src/theme/theme-tokens.spec.ts` dan `apps/mobile/lib/theme.spec.ts`.
- 2026-12-30 — Restruktur informasi web menjadi Beranda (`/`), Logbook (`/logs`), dan Rekap (`/recap`) (Issue #11):
  - Memperbarui sidebar/drawer (`AppLayout`) menjadi 5 menu (`Beranda`, `Logbook`, `Rekap`, `Tag & Kategori`, `Pengaturan`) dengan status aktif presisi serta pengalihan bookmark lama `/#daftar-logbook` -> `/logs` dan `/#rekap` -> `/recap`.
  - Memfokuskan Beranda (`/`) pada hari ini, strip mingguan, progress ringkas bulan ini, ringkasan hari kosong kompak dengan tautan ke `/recap`, dan maks. 5 logbook terbaru dengan tautan ke `/logs`.
  - Membangun halaman khusus Logbook (`/logs`) dengan preset tanggal cepat (`Semua`, `Hari ini`, `Minggu ini`, `Bulan ini`), chip filter aktif yang bisa dihapus per item, ringkasan tanggal Indonesia, konteks hasil, page size `10/25/50`, pagination bernomor dengan ellipsis, dan sinkronisasi URL lengkap.
  - Membangun halaman khusus Rekap (`/recap`) dengan pemilih bulan bersama (`?month=YYYY-MM`), statistik bulanan, kalender kehadiran, daftar hari kerja kosong, serta ekspor PDF/DOCX berjumlah data dan proteksi bulan kosong.
- 2026-12-30 — Koreksi arah brand: rollback logo DD PR #16 dan migrasi logo Android caret/A biru ke web (Issue #17):
  - Me-revert merge commit PR #16 (`7e4a437`) secara bersih sehingga seluruh asset Android/mobile (`apps/mobile/assets/images/*`), `apps/mobile/app.json`, dan login mobile kembali persis seperti sebelum PR #16 (`d9755ce`) tanpa memengaruhi PR #14, serta menghapus seluruh master SVG `DD`, generator logo `DD`, dan test `DD`.
  - Menurunkan asset web mandiri dari sumber Android di `apps/mobile/assets/images/` via `scripts/sync-web-brand-assets.mjs` (read-only terhadap mobile): `apps/web/src/assets/daydone-logo-mark.png` (`128×128`), `apps/web/public/favicon.png` (`48×48`), `favicon-32x32.png`, `favicon-16x16.png`, dan `apple-touch-icon.png` (`180×180`), serta menghapus `apps/web/public/favicon.svg` lama dan memperbarui `apps/web/index.html`.
  - Membuat komponen web `BrandMark` (`apps/web/src/components/ui/brand-mark.tsx`) dengan token tile adaptif Light (`#E6F4FE`) / Dark (`#13233A`) di `apps/web/src/index.css` untuk sidebar, header mobile, drawer, login, dan loading screen dengan aksesibilitas tepat (`aria-hidden` saat dekoratif, `alt="Logo DayDone"` saat standalone).
  - Menambahkan dokumentasi sumber logo & sinkronisasi di `docs/brand-logo.md` serta test `BrandMark` dan integritas asset di `apps/web/src/components/ui/brand-mark.spec.tsx` dan `apps/web/src/theme/brand-assets.spec.ts`.
- 2026-12-31 — Fitur aditif Kalender Magang & Status Hari (Issue #19):
  - Menambahkan enum `CalendarDayStatusType` serta tabel `internship_periods` (dengan partial unique index satu periode aktif per pengguna) dan `calendar_day_statuses` (unique `user_id, date`) beserta RLS melalui migrasi aditif `20261231095500_add_internship_calendar`.
  - Menambahkan type, schema Zod, kode error `CALENDAR_*`, dan logika kalender murni deterministik berbasis UTC di `packages/shared` (`evaluateCalendarDay`, `isDateRequiredForLogbook`, `computeCalendarMonthSummary`, `calculateCalendarStreak`, `computeCalendarPeriodProgress`) tanpa mengubah fungsi fallback lama (`getMissingWeekdays`, `countWeekdaysInMonthUpTo`, `calculateLogStreak`).
  - Menambahkan `CalendarModule` di `apps/api/src/calendar/` (endpoint periode CRUD, `day-statuses` range/upsert/hapus, dan `overview` dengan fallback aman tanpa periode aktif) beserta unit test & E2E (`apps/api/test/calendar.e2e-spec.ts`).
  - Menambahkan UI Pengaturan (`InternshipCalendarSection` + form modal), integrasi Rekap (`CalendarDayStatusModal` + penanda status kalender & ringkasan hari wajib), dan integrasi Beranda (konteks hari ini, progress hari wajib & periode, ringkasan hari kosong, dan streak kalender) dengan fallback otomatis ke Senin–Jumat bila belum ada periode aktif, serta dokumentasi lengkap di `docs/kalender-magang.md`.
- 2027-01-01 — Visual Produktivitas pada halaman Rekap (Issue #21):
  - Memperluas `GET /api/v1/logs/stats?month=YYYY-MM` secara aditif dengan `tagDistribution` (`tagId`, `name`, `slug`, `color`, `logCount` urut menurun lalu nama menaik), `taggedLogCount`, dan `untaggedLogCount` tanpa mengubah field lama (`month`, `totalThisMonth`, `totalAllTime`, `loggedDates`).
  - Menambahkan type & fungsi murni deterministik berbasis UTC di `packages/shared` (`computeRecapConsistencyDonut`, `computeRecapWeeklyConsistency`, `summarizeRecapTagDistribution`, `computeRecapStatusComposition`) tanpa dependency baru maupun library chart eksternal.
  - Membangun 4 komponen visual SVG/CSS ringan berbasis token DayDone (`ConsistencyDonutChart`, `WeeklyConsistencyBarChart`, `TagDistributionBarChart`, `StatusCompositionBarChart`) dalam `RecapVisualSection` dan memasangnya di halaman Rekap setelah 3 kartu ringkasan dan sebelum kalender kehadiran melalui slot opsional `afterSummarySlot` pada `MonthStatsCard` tanpa mengubah Beranda.
  - Menambahkan unit test shared (`recap-visuals.spec.ts`), unit & E2E API (`logs.service.spec.ts`, `logs-stats.e2e-spec.ts`), component test web (`recap-visual-section.spec.tsx`, `recap-page.calendar.spec.tsx`), serta dokumentasi di `docs/visual-produktivitas-rekap.md` dan `docs/04-api-spec.md`.
- 2027-01-01 — Fondasi backend Jadwal Kegiatan (Issue #24):
  - Menambahkan enum `ScheduleEventStatus` (`SCHEDULED`, `DONE`, `CANCELLED`), tabel `schedule_events`, dan tabel pivot `schedule_event_tags` lengkap dengan index rentang dan Row Level Security melalui migrasi aditif `20270101030500_add_schedule_events`.
  - Menambahkan kontrak `@daydone/shared` (`schedule.types.ts`, `schedule.schema.ts`, `SCHEDULE_EVENT_NOT_FOUND`, `SCHEDULE_TAG_NOT_FOUND`) dengan validasi ketat ISO datetime ber-offset, zona waktu IANA, durasi ≤ 31 hari, rentang query ≤ 62 hari, dan maks. 10 tag unik beserta unit test (`schedule.schema.spec.ts`).
  - Menambahkan `ScheduleModule` terpisah dari `CalendarModule` di `apps/api/src/schedule/` (`GET/POST /schedule/events`, `GET/PATCH/DELETE /schedule/events/:id`, `PATCH /schedule/events/:id/status`) dengan semantik overlap (`startAt < to` & `endAt > from`), urutan deterministik, transaksi validasi tag anti-IDOR, dokumentasi Swagger, unit test (`schedule.service.spec.ts`), dan E2E test (`schedule.e2e-spec.ts` + assertion Swagger di `swagger.e2e-spec.ts`).
  - Memperbarui dokumentasi kontrak di `docs/04-api-spec.md` dan menambahkan dokumentasi domain di `docs/jadwal-kegiatan-backend.md`.
- 2027-01-01 — Frontend web Jadwal Kegiatan `/schedule` (Issue #26):
  - Menambahkan API client & React Query hooks (`apps/web/src/api/schedule.ts`) dengan rentang query terbatas `<= 62 hari` dan invalidasi otomatis lintas view serta kartu Beranda, serta utilitas murni tanggal/timezone/URL/layout overlap/deteksi konflik (`apps/web/src/lib/schedule-date.ts`, `apps/web/src/components/schedule/schedule-layout.ts`) tanpa library kalender/tanggal eksternal.
  - Menambahkan route terproteksi `/schedule` (lazy-loaded di `App.tsx`) dan menu **Jadwal** di sidebar/drawer `AppLayout` (antara Beranda dan Logbook) dengan state URL `view`/`date`/`tagId`/`status` ternormalisasi.
  - Membangun `SchedulePage` dengan komposisi panel kiri (mini calendar, ringkasan tanggal terpilih, konteks Kalender Magang informatif, filter tag & status; collapsible di mobile) dan 3 view utama: **Minggu** (grid 7 hari 00:00–24:00, strip harian, garis waktu saat ini, overlap berdampingan, klik slot), **Bulan** (grid 6 minggu penuh, maks. 3 item + `+N jadwal lainnya`), dan **Agenda** (tampilan utama nyaman di mobile), lengkap dengan modal tambah/edit berperingatan konflik serta modal detail dengan aksi status/hapus.
  - Menambahkan kartu ringkas **Jadwal Hari Ini** (`TodayScheduleCard`, maks. 3 agenda) di Beranda, prefill draft **Buat Logbook** dari jadwal selesai di `LogFormPage` tanpa auto-save/penimpaan, unit & component test menyeluruh, serta dokumentasi di `docs/jadwal-kegiatan-frontend.md`.
