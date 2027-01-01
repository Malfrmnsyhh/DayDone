# Fondasi Backend Jadwal Kegiatan (`schedule`)

Dokumen ini menjelaskan keputusan desain, model data, dan kontrak backend untuk domain **Jadwal Kegiatan** (`schedule`) pada Issue #24. Tahap ini hanya membangun fondasi backend; UI `/schedule` dan integrasinya akan dibangun pada issue frontend terpisah.

## 1. Perbedaan Jadwal Kegiatan (`schedule`) dan Kalender Magang (`calendar`)

| Aspek | Kalender Magang (`calendar`) | Jadwal Kegiatan (`schedule`) |
|---|---|---|
| Tujuan | Mengatur periode magang, hari kerja rutin, dan pengecualian status hari (libur/cuti/sakit/izin/WFH/hari kerja tambahan) untuk perhitungan kewajiban logbook, streak, dan progress | Merencanakan agenda/kegiatan spesifik pada tanggal dan rentang jam tertentu |
| Granularitas waktu | Tanggal kalender lokal (`YYYY-MM-DD`, tanpa jam) | Rentang timestamp UTC (`startAt` – `endAt`) + nama zona waktu IANA |
| Domain & modul | `apps/api/src/calendar/` (`internship_periods`, `calendar_day_statuses`) | `apps/api/src/schedule/` (`schedule_events`, `schedule_event_tags`) |
| Dampak ke logbook | Menentukan hari wajib, hari kosong, dan streak | Belum memengaruhi perhitungan kewajiban/streak; nantinya dipakai sebagai sumber "Buat Logbook" di tahap frontend |

Kedua domain sengaja dipisahkan agar makna data Kalender Magang tidak tercampur dengan jadwal harian.

## 2. Model Data & Relasi Tag

Migrasi aditif `20270101030500_add_schedule_events` menambahkan:

- **Enum `ScheduleEventStatus`:** `SCHEDULED`, `DONE`, `CANCELLED`.
- **Tabel `schedule_events`:**
  - `id` (UUID PK), `user_id` (UUID FK ke `users.id`, `ON DELETE CASCADE`).
  - `title` (wajib, 1–120 karakter), `description` (nullable text, maks. 2.000 karakter), `location` (nullable, maks. 200 karakter).
  - `start_at` & `end_at` (`TIMESTAMPTZ(3)`), `timezone` (default `Asia/Jakarta`), `all_day` (default `false`).
  - `status` (`ScheduleEventStatus`, default `SCHEDULED`), `reminder_minutes` (integer nullable, `0–10.080`).
  - `created_at`, `updated_at`.
  - Index `(user_id, start_at)` dan `(user_id, end_at)` untuk mempercepat query rentang per pengguna.
- **Tabel pivot `schedule_event_tags`:**
  - Composite PK `(schedule_event_id, tag_id)` dengan FK cascade ke `schedule_events.id` dan `tags.id`, serta index pada `tag_id`.
- **Keamanan database:** Row Level Security (`ENABLE ROW LEVEL SECURITY`) diaktifkan pada kedua tabel baru, mengikuti pola migrasi Kalender Magang.
- **Aturan relasi tag:**
  - Maksimal 10 tag unik per jadwal (`tagIds` duplikat ditolak `400`).
  - Create dan update memvalidasi kepemilikan seluruh `tagIds` milik `userId` di dalam transaksi `prisma.$transaction` sebelum menulis data; bila ada tag yang tidak ditemukan atau milik pengguna lain, backend melempar `404 SCHEDULE_TAG_NOT_FOUND` (dipilih secara eksplisit terpisah dari `TAG_NOT_FOUND` agar error domain jadwal langsung teridentifikasi di client dan teruji di unit/E2E test) dan tidak ada data parsial yang tersimpan.
  - Pada `PATCH /schedule/events/:id`, mengirim `tagIds` mengganti seluruh daftar tag lama (`[]` menghapus semua relasi), sedangkan tidak mengirim `tagIds` mempertahankan relasi lama.
  - Response selalu mengembalikan `tags` (`TagSummary[]`) terurut deterministik berdasarkan `name` menaik.
  - `DELETE /schedule/events/:id` menghapus jadwal beserta relasi pivot melalui cascade tanpa menghapus master tag.

## 3. Semantik Overlap Query & Konflik Jadwal

- Daftar jadwal (`GET /api/v1/schedule/events?from=...&to=...`) menggunakan semantik **overlap ketat**:
  `startAt < to` **DAN** `endAt > from`.
- Dengan aturan ini, jadwal yang dimulai sebelum `from` namun selesai setelah `from` (misalnya melintasi batas hari/minggu/bulan) tetap muncul, sementara jadwal yang selesai tepat di `from` (`endAt === from`) tidak ikut terbawa.
- Rentang query dibatasi maksimal **62 hari** (`from < to`).
- Hasil selalu diurutkan deterministik: `startAt` menaik, lalu `createdAt` menaik, lalu `id` menaik.
- **Jadwal tumpang tindih diizinkan:** backend tidak menolak dua jadwal pada waktu yang sama; deteksi dan peringatan konflik adalah urusan frontend pada tahap berikutnya.

## 4. Penyimpanan UTC & Zona Waktu IANA

- `startAt` dan `endAt` wajib dikirim sebagai ISO 8601 datetime dengan offset/timezone eksplisit dan disimpan sebagai `TIMESTAMPTZ(3)` (UTC) di PostgreSQL.
- `timezone` menyimpan nama zona waktu IANA valid milik pengguna (misalnya `Asia/Jakarta`, default `Asia/Jakarta`); offset mentah seperti `+07:00` ditolak.
- Untuk jadwal `allDay: true`, frontend tetap mengirim batas `startAt` dan `endAt` eksplisit—backend tidak menebak batas tanggal lokal secara implisit.
- Durasi satu jadwal dibatasi maksimal **31 hari** (`endAt > startAt`). Pada `PATCH` parsial yang hanya mengubah salah satu dari `startAt` atau `endAt`, service memvalidasi pasangan waktu final terhadap data tersimpan.

## 5. Status Jadwal

- Status bawaan jadwal baru adalah `SCHEDULED`.
- Perubahan status hanya dilakukan lewat `PATCH /api/v1/schedule/events/:id/status` dengan nilai `SCHEDULED`, `DONE`, atau `CANCELLED`.
- Seluruh query dan mutasi di-scope ketat ke pengguna login; jadwal milik pengguna lain selalu dibalas `404 SCHEDULE_EVENT_NOT_FOUND`.

## 6. Hal yang Sengaja Ditunda (Di Luar Scope Tahap Ini)

- Halaman frontend `/schedule` (grid Hari/Minggu/Bulan/Agenda, mini calendar, filter UI, dan form jadwal).
- Integrasi widget jadwal di Beranda dan tombol *"Buat Logbook dari Jadwal"*.
- Overlay tampilan bersama Kalender Magang di UI.
- Jadwal berulang (*recurrence* / RRULE).
- Pengiriman notifikasi aktif (`reminderMinutes` pada tahap ini hanya disimpan).
- Drag-and-drop / resize jadwal di kalender.
- Sinkronisasi Google Calendar.
- Peserta/undangan (*attendees*) dan lampiran file pada jadwal.
- Implementasi aplikasi mobile (`apps/mobile`).
