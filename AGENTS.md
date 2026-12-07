# AGENTS.md — Panduan Kerja untuk AI Agent

Dokumen ini adalah acuan utama bagi AI agent yang melanjutkan pengembangan DayDone. Bila ada konflik dengan dokumen lain, urutan prioritasnya: instruksi langsung dari pemilik proyek → `AGENTS.md` ini → dokumen di `docs/` → `apps/*/AGENTS.md` bawaan framework.

## 1. Konteks singkat

- **Produk**: logbook harian untuk mahasiswa magang (tanggal, deskripsi, foto opsional). Detail di `docs/01-prd.md`.
- **Pemilik proyek** sedang belajar NestJS. Ia menulis bagian awal sendiri, lalu menyerahkan ke agent. Tulis kode yang mudah dibaca dan dipelajari: nama yang jelas, fungsi kecil, komentar singkat hanya di bagian yang tidak jelas dengan sendirinya. Setiap selesai task, tulis ringkasan "apa yang dibuat dan kenapa" yang bisa dipelajari pemilik.
- **Bahasa**: kode, nama variabel, dan pesan commit dalam bahasa Inggris. Pesan error yang dilihat pengguna akhir dan dokumentasi di `docs/` dalam bahasa Indonesia.

## 2. Urutan membaca di awal sesi

1. `docs/progress.md` untuk tahu status terakhir dan task berikutnya.
2. Task terkait di `docs/09-roadmap.md` beserta acceptance criteria-nya.
3. Dokumen yang relevan dengan task (API spec, data model, auth, dll).
4. Kode yang benar-benar ada di repo. **Kode adalah sumber kebenaran tentang status saat ini**; bila `progress.md` tidak cocok dengan kode, percayai kode lalu perbarui `progress.md`.

## 3. Struktur repo

```
DayDone/
├── apps/
│   ├── api/        NestJS REST API (ESM, Vitest, Prisma)
│   ├── web/        React + Vite dashboard (M7)
│   └── mobile/     Expo React Native (Expo Router, Vitest tanpa renderer RN)
├── packages/
│   └── shared/     Schema Zod + tipe bersama (@daydone/shared)
├── docs/
├── AGENTS.md
├── pnpm-workspace.yaml
└── package.json
```

## 4. Perintah

### Monorepo (dari root)

| Tujuan | Perintah |
|---|---|
| Install semua dependency | `pnpm install` |
| Build seluruh paket (shared -> api & web) | `pnpm build` |
| Unit test seluruh paket | `pnpm test` |
| Lint seluruh paket | `pnpm lint` |
| Format seluruh paket | `pnpm format` |

### Backend (`apps/api`)

| Tujuan | Perintah |
|---|---|
| Dev server API | `pnpm --filter api start:dev` (atau `pnpm start:dev` di `apps/api`) |
| Build API | `pnpm --filter api build` |
| Unit test API | `pnpm --filter api test` |
| E2E test API | `pnpm --filter api test:e2e` |
| Buat migrasi baru | `pnpm --filter api exec prisma migrate dev --name <nama>` |
| Generate Prisma Client | `pnpm --filter api exec prisma generate` |
| Generate file Nest | `pnpm --filter api exec nest g <module\|controller\|service> <nama> --no-spec` |

### Web Dashboard (`apps/web`)

| Tujuan | Perintah |
|---|---|
| Dev server Web (port 5173) | `pnpm --filter web dev` |
| Build Web | `pnpm --filter web build` |
| Unit test Web | `pnpm --filter web test` |
| Lint Web | `pnpm --filter web lint` |

### Paket Shared (`packages/shared`)

| Tujuan | Perintah |
|---|---|
| Build shared | `pnpm --filter @daydone/shared build` |
| Unit test shared | `pnpm --filter @daydone/shared test` |

Sebelum menyatakan task selesai, `pnpm build`, `pnpm lint`, dan `pnpm test` harus lolos.

## 5. Aturan wajib (non-negotiable)

1. **ESM**: proyek API memakai ES Modules. Import relatif wajib berakhiran `.js` (contoh: `import { LogsService } from './logs.service.js'`). Gunakan `import type` untuk import yang hanya tipe.
2. **Validasi dengan Zod**: semua input (`@Body`, `@Query`, `@Param`) divalidasi lewat opsi `schema` dan `StandardSchemaValidationPipe` global. Jangan menambahkan class-validator. Lihat ADR-0006.
3. **Scoping per user**: setiap query ke data milik pengguna **wajib** difilter dengan `userId` dari JWT. Tidak boleh ada endpoint yang mengambil `LogEntry` atau `Attachment` hanya berdasarkan `id`. Data milik pengguna lain dibalas `404`, bukan `403`, supaya keberadaan data tidak bocor.
4. **Tanggal logbook**: di batas API, tanggal selalu string `YYYY-MM-DD`. Di database bertipe `@db.Date`. Konversi hanya lewat helper di `src/common/date.ts`. Jangan memakai `new Date()` lokal untuk tanggal logbook. Lihat `docs/03-data-model.md`.
5. **Rahasia**: jangan pernah commit `.env`, jangan pernah me-log token (Google access/refresh token, JWT, refresh token sesi), dan jangan mengembalikan refresh token Google ke client dalam bentuk apa pun.
6. **Google Drive hanya lewat abstraksi**: modul lain tidak boleh memanggil `googleapis` langsung. Semua akses file lewat interface `StorageProvider` (lihat `docs/02-architecture.md`).
7. **Migrasi**: jangan mengedit file migrasi yang sudah ter-commit. Perubahan skema selalu lewat migrasi baru.
8. **Controller tipis**: controller hanya membaca request dan memanggil service. Logika bisnis ada di service.
9. **Dependency baru**: hanya tambahkan bila benar-benar dibutuhkan, dan sebutkan alasannya di ringkasan task. Utamakan yang sudah tercantum di dokumen ini.
10. **Kontrak API**: jangan mengubah bentuk request/response di luar `docs/04-api-spec.md`. Bila perubahan perlu, perbarui spec dalam commit yang sama.

## 6. Alur kerja per task

1. Pilih task berikutnya dari `docs/progress.md` (atau yang diminta pemilik).
2. Tulis rencana singkat: file yang akan dibuat/diubah, dan cara mengujinya.
3. Implementasi dalam langkah kecil. Satu task = satu atau beberapa commit kecil yang masing-masing tetap bisa di-build.
4. Tulis atau perbarui test sesuai `docs/08-testing.md`.
5. Jalankan build, lint, dan test.
6. Perbarui `docs/progress.md` (centang task, catat keputusan kecil dan hal yang perlu diketahui pemilik).
7. Tulis ringkasan untuk pemilik: apa yang dibuat, kenapa, cara mencobanya (contoh request), dan konsep NestJS yang dipakai.

## 6a. Aturan Commit Atomik & Granular

Aturan permanen untuk semua agent dan kontributor:

1. **Conventional Commits** dalam bahasa Inggris: `feat|fix|refactor|test|docs|chore(<scope>): <ringkasan>`. Scope: `api`, `web`, `mobile`, `shared`.
2. **1 unit logis = 1 commit.** Jangan menggabungkan beberapa helper, komponen, layar, atau test dalam satu commit.
3. **Test dipisah.** Setiap file `*.spec.*` di-commit sendiri dengan prefix `test(<scope>):`, tepat setelah commit implementasinya.
4. **Urutan bottom-up.** Commit dari lapisan paling bawah (helper murni, data layer) ke atas (komponen, layar, integrasi, dokumentasi), sehingga tidak ada commit dengan import yang belum ada. Bila sebuah layar mengimpor rute atau komponen lain, commit dependensinya lebih dulu.
5. **Staging eksplisit.** Selalu `git add <path-spesifik>`. Dilarang `git add .` dan `git add -A`.
6. **Hijau sebelum commit.** `pnpm lint`, `pnpm build`, dan `pnpm test` untuk paket yang berubah harus lolos sebelum commit.
7. **Jangan membuat commit kosong** dan jangan menulis ulang commit yang sudah di-push.

## 7. Definition of Done

Sebuah task dianggap selesai bila:

- [ ] Semua acceptance criteria di `docs/09-roadmap.md` terpenuhi.
- [ ] `pnpm build`, `pnpm lint`, `pnpm test` lolos (dan `pnpm test:e2e` bila task menyentuh endpoint).
- [ ] Endpoint baru atau yang berubah sesuai `docs/04-api-spec.md`.
- [ ] Tidak ada query data pengguna yang tidak di-scope dengan `userId`.
- [ ] Tidak ada rahasia di kode, log, atau commit.
- [ ] `docs/progress.md` sudah diperbarui.

## 8. Kapan harus berhenti dan bertanya

Hentikan pekerjaan dan tanyakan ke pemilik bila:

- Task membutuhkan kredensial atau akses yang belum ada (Supabase, Google Cloud, akun deploy).
- Ada keputusan produk yang belum tercantum di `docs/01-prd.md` (bagian "Pertanyaan terbuka").
- Perubahan akan melanggar salah satu aturan di bagian 5 atau ADR yang berstatus Accepted.
- Ditemukan bahwa dokumen saling bertentangan.
- Butuh menghapus data, me-reset database, atau melakukan force push.

## 9. Hal yang sering salah (baca sebelum menulis kode)

- Prisma 7 memakai `prisma.config.ts` dan driver adapter (`@prisma/adapter-pg`). Client di-generate ke `src/generated/prisma` dan di-import dari `./generated/prisma/client.js`, bukan dari `@prisma/client`. Cek dokumentasi resmi Prisma bila ada error konfigurasi.
- Kolom `@db.Date` dikembalikan Prisma sebagai objek `Date` pada 00:00 UTC. Ubah ke string dengan `toISOString().slice(0, 10)`, jangan dengan method lokal seperti `getDate()`.
- Google hanya mengirim refresh token saat pengguna memberi persetujuan pertama kali. Jangan menimpa refresh token yang tersimpan dengan `null`.
- Pengguna bisa tidak mencentang izin Drive di layar persetujuan Google (granular consent). Selalu periksa scope yang benar-benar diberikan.
- Tag `<img>` di web tidak bisa mengirim header `Authorization`. Karena itu gambar ditampilkan lewat signed URL berumur pendek, lihat `docs/05-auth-and-storage.md`.
- Nest CLI versi ini membuat proyek ESM dengan Vitest, sedangkan banyak tutorial lama memakai CommonJS dan Jest. Jangan mengonversi proyek ke CommonJS.
