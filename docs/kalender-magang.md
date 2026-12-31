# Kalender Magang & Status Hari DayDone

Dokumen ini menjelaskan desain, aturan semantik, skema database, endpoint API, dan integrasi web fitur **Kalender Magang** (Issue #19).

## 1. Semantik Aturan Kalender

### Periode Magang
- Pengguna dapat menyimpan riwayat beberapa periode magang, namun hanya **maksimal satu periode aktif** pada satu waktu (ditegakkan secara transaksional di API sekaligus melalui *partial unique index* PostgreSQL `internship_periods_one_active_per_user_idx`).
- Rentang tanggal antar-periode milik pengguna yang sama **tidak boleh tumpang tindih** (`409 CALENDAR_PERIOD_OVERLAP`).
- Seluruh tanggal memakai format kalender lokal `YYYY-MM-DD` (kolom `@db.Date`), tanpa jam dan tanpa pergeseran zona waktu.
- `workdays` memakai angka JavaScript `0` (Minggu) s.d. `6` (Sabtu), unik, minimal 1 hari (default `[1, 2, 3, 4, 5]`).

### Status Khusus Per Tanggal
Hanya pengecualian dari aturan hari kerja rutin yang disimpan di `calendar_day_statuses` (maksimal satu status per tanggal per pengguna, dengan catatan opsional maks. 200 karakter):

| Status | Label UI | Wajib Logbook? | Pengaruh Hari Kosong & Progress | Pengaruh Streak |
|---|---|---|---|---|
| `HOLIDAY` | Libur | Tidak | Keluar dari hari kosong & penyebut progress | Dilewati (tidak memutus, tidak menambah) |
| `LEAVE` | Cuti | Tidak | Keluar dari hari kosong & penyebut progress | Dilewati (tidak memutus, tidak menambah) |
| `SICK` | Sakit | Tidak | Keluar dari hari kosong & penyebut progress | Dilewati (tidak memutus, tidak menambah) |
| `PERMISSION` | Izin | Tidak | Keluar dari hari kosong & penyebut progress | Dilewati (tidak memutus, tidak menambah) |
| `WFH` | WFH | **Ya** | Masuk penyebut & hari kosong bila belum diisi | Menambah bila terisi; memutus bila lampau & kosong |
| `EXTRA_WORKDAY` | Hari Kerja Tambahan | **Ya** | Wajib logbook meski jatuh di hari non-kerja rutin | Menambah bila terisi; memutus bila lampau & kosong |

### Aturan Tambahan & Fallback
- Tanggal di luar rentang periode aktif tidak wajib logbook dan tidak dihitung sebagai hari kosong.
- Logbook tetap boleh dibuat pada hari tidak wajib (`HOLIDAY`, `LEAVE`, `SICK`, `PERMISSION`, hari non-kerja, atau di luar periode); logbook tetap tampil dan terhitung pada total logbook, tetapi **tidak mengubah status hari** dan **tidak menambah streak kewajiban**.
- Hari ini (`today`) yang wajib tetapi belum diisi belum memutus streak sebelum hari berakhir.
- Bila pengguna **belum memiliki periode aktif**, seluruh tampilan web (Beranda & Rekap) secara otomatis memakai perilaku fallback lama **Senin–Jumat** (`getMissingWeekdays`, `countWeekdaysInMonthUpTo`, `calculateLogStreak`) tanpa error.

## 2. Skema Database & Migrasi

Migrasi aditif: `apps/api/prisma/migrations/20261231095500_add_internship_calendar/migration.sql`

- Enum `CalendarDayStatusType` (`HOLIDAY`, `LEAVE`, `SICK`, `PERMISSION`, `WFH`, `EXTRA_WORKDAY`).
- Tabel `internship_periods`: `id`, `user_id` (FK `users`, cascade), `name`, `institution?`, `start_date`, `end_date`, `workdays`, `target_log_count?`, `is_active`, `created_at`, `updated_at` + index `(user_id)`, `(user_id, is_active)`, dan partial unique index `internship_periods_one_active_per_user_idx`.
- Tabel `calendar_day_statuses`: `id`, `user_id` (FK `users`, cascade), `period_id` (FK `internship_periods`, cascade), `date`, `status`, `note?`, `created_at`, `updated_at` + unique `(user_id, date)`, index `(user_id, date)`, index `(period_id)`.
- Row Level Security (`ENABLE ROW LEVEL SECURITY`) diaktifkan pada kedua tabel baru.

## 3. Endpoint API (`/api/v1/calendar`)

Seluruh endpoint memerlukan autentikasi Bearer JWT dan ter-scope ketat ke `userId` pengguna login:

- `GET /api/v1/calendar/periods` — daftar riwayat periode magang (periode aktif di urutan pertama).
- `POST /api/v1/calendar/periods` — membuat periode baru (anti-overlap `409 CALENDAR_PERIOD_OVERLAP`, menonaktifkan periode aktif lain secara transaksional bila `isActive=true`).
- `PATCH /api/v1/calendar/periods/:id` — mengubah data/status aktif periode.
- `DELETE /api/v1/calendar/periods/:id` — menghapus periode beserta status tanggal di dalamnya (logbook tetap utuh).
- `GET /api/v1/calendar/day-statuses?from=YYYY-MM-DD&to=YYYY-MM-DD` — daftar status tanggal dalam rentang maksimal 366 hari inklusif.
- `PUT /api/v1/calendar/day-statuses/:date` — upsert status khusus & catatan pada satu tanggal (menolak tanggal di luar periode `400 CALENDAR_DATE_OUT_OF_PERIOD`, tanpa periode aktif `400 CALENDAR_NO_ACTIVE_PERIOD`, atau periode asing `404 CALENDAR_PERIOD_NOT_FOUND`).
- `DELETE /api/v1/calendar/day-statuses/:date` — menghapus status khusus sehingga tanggal kembali mengikuti aturan hari kerja rutin.
- `GET /api/v1/calendar/overview?month=YYYY-MM&today=YYYY-MM-DD` — ringkasan periode aktif, status hari ini, daftar status bulan terpilih, ringkasan bulan, streak, dan progress periode; aman dipanggil tanpa periode aktif (`hasActivePeriod: false`, `fallbackMode: 'WEEKDAYS_MON_FRI'`).

## 4. Integrasi Web (Additive-Only)

- **Shared (`packages/shared`):** type `InternshipPeriod`, `CalendarDayStatus`, `CalendarOverview`, schema Zod (`calendar.schema.ts`), dan fungsi murni deterministik (`evaluateCalendarDay`, `isDateRequiredForLogbook`, `computeCalendarMonthSummary`, `calculateCalendarStreak`, `computeCalendarPeriodProgress`).
- **Pengaturan (`/settings`):** section baru `InternshipCalendarSection` (daftar periode aktif & riwayat, form buat/ubah, aktivasi satu klik, hapus dengan konfirmasi, empty state).
- **Rekap (`/recap`):** penanda & label aksesibel status khusus di kalender bulanan, dialog `CalendarDayStatusModal` untuk tambah/ubah/hapus status & catatan, serta statistik & hari kosong berbasis Kalender Magang.
- **Beranda (`/`):** konteks hari ini pada `TodayCard` (CTA menulis logbook tetap tersedia di hari tidak wajib), penanda pada `WeeklyDateStrip`, serta progress, ringkasan hari kosong, progress periode, dan streak berbasis Kalender Magang.
