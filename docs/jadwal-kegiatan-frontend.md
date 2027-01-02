# Frontend Web Jadwal Kegiatan (`/schedule`)

Dokumen ini merangkum arsitektur, perilaku tampilan, manajemen state, dan titik integrasi frontend web **Jadwal Kegiatan** pada Issue #26 (memanfaatkan fondasi backend Issue #24 / PR #25 `f05b609` tanpa mengubah API, migrasi, atau mobile).

## 1. Route, Navigasi, dan State URL

- **Route terproteksi:** `/schedule` (di-lazy load melalui `React.lazy` di `apps/web/src/App.tsx` agar chunk utama Vite tetap ringan di bawah 500 kB).
- **Navigasi sidebar & mobile drawer (`AppLayout`):** Menu **Jadwal** dengan ikon kalender ditempatkan setelah **Beranda** dan sebelum **Logbook** (`Beranda` → `Jadwal` → `Logbook` → `Rekap` → `Tag & Kategori` → `Pengaturan`).
- **State URL (`useSearchParams`):**
  - `view=week|month|agenda` — default `week` di desktop, dan `agenda` pada layar kecil (`< 768px`).
  - `date=YYYY-MM-DD` — tanggal jangkar aktif (default tanggal lokal hari ini).
  - `tagId=<uuid>` — filter tag opsional.
  - `status=SCHEDULED|DONE|CANCELLED` — filter status opsional.
- **Normalisasi parameter:** `parseScheduleUrlParams` di `apps/web/src/lib/schedule-date.ts` memvalidasi seluruh parameter; nilai tidak valid (tanggal mustahil seperti `2027-02-31`, `view` asing, `tagId` bukan UUID, atau `status` tidak dikenal) otomatis dinormalisasi ke nilai aman dengan `{ replace: true }` tanpa menyebabkan error halaman atau mengirim filter tidak valid ke API.

## 2. View Minggu, Bulan, dan Agenda

Seluruh view memakai rentang query terbatas `<= 62 hari` sesuai batas backend (`getViewQueryRange`):

- **Minggu (`view=week`, 7 hari — Senin s.d. Minggu):**
  - Grid 7 kolom Senin–Minggu dengan header tanggal, penanda hari ini, dan konteks ringkas Kalender Magang.
  - Strip khusus **Harian** (all-day dan multi-hari) di atas grid jam, termasuk panah `←`/`→` untuk jadwal yang melewati batas minggu.
  - Sumbu jam penuh **00:00–24:00** (`56px/jam`, auto-scroll awal ke pukul `07:00`) sehingga jadwal dini hari maupun larut malam tetap dapat diakses tanpa hilang.
  - Garis indikator waktu saat ini pada kolom hari berjalan.
  - Kartu jadwal berwarna mengikuti tag pertama (`TAG_COLOR_CLASSES`); jadwal tanpa tag memakai permukaan netral dengan aksen kiri DayDone.
  - Jadwal yang saling tumpang tindih pada hari yang sama dihitung penempatan kolom berdampingannya secara murni melalui `layoutOverlappingTimedSegments`.
  - Klik slot jam kosong membuka modal tambah jadwal dengan tanggal dan jam awal/akhir terisi otomatis; klik kartu membuka modal detail.
  - Tombol Sebelumnya/Berikutnya menggeser `date` sebanyak **7 hari**.
- **Bulan (`view=month`, 42 hari — grid penuh 6 minggu):**
  - Menampilkan tepat 6 minggu dimulai Senin, termasuk tanggal bulan sebelumnya/sesudahnya (tampil lebih redup namun tetap bisa dipilih).
  - Query API mencakup seluruh rentang 42 hari yang terlihat agar jadwal pada tanggal tepi bulan tetap muncul.
  - Setiap sel menampilkan maksimal **3 jadwal ringkas**; bila lebih banyak, menampilkan tombol `+N jadwal lainnya` yang membuka tampilan Agenda pada tanggal tersebut.
  - Tombol Sebelumnya/Berikutnya menggeser `date` sebanyak **1 bulan**.
- **Agenda (`view=agenda`, 14 hari):**
  - Mengelompokkan jadwal per tanggal dalam rentang 14 hari mulai dari `date`, melewati tanggal kosong sambil tetap menjaga konteks rentang dan tanggal terpilih.
  - Setiap item menampilkan waktu / `Sepanjang hari`, judul, badge status non-warna (ikon centang untuk Selesai, coretan/ikon batal untuk Dibatalkan), tag, dan lokasi.
  - Tombol Sebelumnya/Berikutnya menggeser `date` sebanyak **7 hari**.

## 3. Perilaku Mobile & Panel Kiri

- Pada desktop (`>= 1024px`), panel kiri (`296px`) menampilkan **Mini Calendar bulanan**, **Ringkasan Tanggal Terpilih + Konteks Kalender Magang**, **Filter Status**, dan **Filter Tag** berwarna, berdampingan dengan view aktif di kanan tanpa overflow horizontal.
- Pada layar kecil (`< 768px`), halaman tidak memaksakan grid mingguan 7 kolom sempit: view `week` dialihkan secara nyaman ke **Agenda**, panel mini calendar & filter tersedia melalui tombol collapsible **Kalender & Filter**, dan modal form/detail tampil nyaman memenuhi layar.

## 4. Timezone, All-Day, dan Segmentasi Multi-Hari

- Konversi tanggal/jam dinding ke ISO ber-offset (`zonedWallTimeToIso`) dan pemformatan ISO dari API ke waktu dinding (`isoToZonedParts`) memakai `Intl.DateTimeFormat` pada timezone jadwal (default `Asia/Jakarta`) tanpa bergantung pada zona waktu mesin test dan tanpa library tanggal eksternal.
- Untuk jadwal `allDay: true`, frontend selalu mengirim batas ISO eksplisit half-open `[startDate 00:00:00, (endDate + 1) 00:00:00)` pada timezone jadwal; backend tidak menebak tanggal lokal.
- `segmentEventByDays` memotong jadwal multi-hari ke segmen tiap tanggal yang terlihat, sementara jadwal biasa yang berakhir tepat pukul `00:00` hari berikutnya (`22:00–24:00`) tidak bocor ke hari berikutnya.

## 5. Deteksi Konflik Jadwal

- Sebelum menyimpan pada form tambah/edit, `detectScheduleConflicts` memeriksa tumpang tindih dengan jadwal aktif yang terlihat/termuat (mengabaikan diri sendiri saat edit dan **tidak** menganggap jadwal `CANCELLED` sebagai konflik aktif).
- Bila ada konflik, form menampilkan peringatan jelas berisi daftar jadwal yang bertabrakan beserta pilihan **Ubah Waktu** atau **Tetap Simpan Jadwal**. Pengguna tetap diizinkan menyimpan jadwal tumpang tindih setelah konfirmasi.
- Pada mode edit, perubahan field jadwal dikirim melalui `PATCH /api/v1/schedule/events/:id` dan perubahan status melalui `PATCH /api/v1/schedule/events/:id/status` sesuai kontrak PR #25.

## 6. Integrasi Kalender Magang, Beranda, dan Buat Logbook

- **Overlay Kalender Magang:** `resolveScheduleDayCalendarContext` memetakan data `useCalendarOverview` & `useCalendarDayStatuses` menjadi label informatif (`Hari Kerja`, `WFH`, `Hari Kerja Tambahan`, `Libur`, `Cuti`, `Sakit`, `Izin`, `Hari Non-Kerja`, `Di Luar Periode`). Bersifat murni informatif (membuat jadwal pada hari libur/sakit/izin tetap diizinkan), dan bila belum ada periode aktif atau query kalender gagal, halaman Jadwal tetap bekerja penuh tanpa overlay.
- **Beranda (`TodayScheduleCard`):** Kartu ringkas **Jadwal Hari Ini** menampilkan maksimal 3 agenda hari ini dengan penonjolan agenda yang sedang berlangsung atau berikutnya, tautan ke `/schedule`, empty state, serta loading/error state aman yang tidak memblokir Beranda. Seluruh mutasi di `/schedule` menginvalidasi prefix `['schedule']` sehingga kartu Beranda ikut terbarui otomatis.
- **Buat Logbook (`LogFormPage`):** Jadwal berstatus `DONE` menyediakan tombol **Buat Logbook** yang membuka `/logs/new` dengan draft terisi (tanggal mulai sesuai timezone jadwal, deskripsi dari judul/deskripsi/lokasi jadwal, dan tag jadwal yang masih tersedia maksimal 5 tag). Pengguna tetap meninjau dan menyimpan secara sadar; sistem tidak pernah membuat atau menimpa logbook otomatis (konflik tanggal tetap ditangani alur `409 LOG_DATE_CONFLICT` yang sudah ada).

## 7. Hal yang Sengaja Ditunda (Di Luar Scope)

- Drag-and-drop atau resize jadwal di kalender.
- Jadwal berulang (*recurrence* / RRULE).
- Notifikasi atau pengingat aktif (nilai `reminderMinutes` hanya disimpan dan ditampilkan).
- Sinkronisasi Google Calendar.
- Peserta/undangan (*attendees*) dan lampiran file pada jadwal.
- Implementasi aplikasi mobile native (`apps/mobile`).
