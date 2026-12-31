# Visual Produktivitas Halaman Rekap (`/recap`)

Dokumen ini menjelaskan semantik perhitungan, perluasan kontrak API statistik, dan komponen UI **Visual Produktivitas** pada halaman Rekap DayDone (Issue #21).

> **Prinsip Pengukuran:** Visual ini mengukur **konsistensi pencatatan** dan **distribusi pemakaian tag/status**, bukan kualitas hasil kerja. Tidak ada skor produktivitas, ranking, rekomendasi AI, maupun tren 6 bulan pada fitur ini.

## 1. Empat Visual yang Ditampilkan

Section **Visual Produktivitas** ditempatkan pada halaman Rekap tepat **setelah 3 kartu ringkasan** dan **sebelum kalender kehadiran** (melalui prop opsional `afterSummarySlot` pada `MonthStatsCard`), mengikuti pemilih bulan `?month=YYYY-MM` dan mendukung tema Light/Dark/System serta `prefers-reduced-motion` tanpa library chart eksternal:

1. **Donut Konsistensi Hari Wajib (`ConsistencyDonutChart`):**
   - Menghitung hari wajib yang sudah berjalan sampai `today` (terisi vs belum terisi) beserta persentase dan angka asli (`Terisi X hari`, `Belum terisi Y hari`).
   - Mematuhi Kalender Magang (`HOLIDAY`, `LEAVE`, `SICK`, `PERMISSION` keluar dari penyebut; `WFH` dan `EXTRA_WORKDAY` tetap wajib; hari mendatang & tanggal di luar periode keluar dari penyebut; logbook pada hari tidak wajib tetap tersimpan tanpa mengubah persentase kewajiban).
   - Fallback ke jadwal bawaan Senin–Jumat bila belum ada periode aktif.
   - Bila belum ada hari wajib berjalan, menampilkan empty state jujur (bukan `0%` kegagalan).

2. **Bar Konsistensi Mingguan (`WeeklyConsistencyBarChart`):**
   - Memecah bulan terpilih ke minggu kalender Senin–Minggu yang beririsan dengan bulan tersebut (hanya tanggal dalam bulan terpilih yang dihitung).
   - Menampilkan `Minggu 1`, `Minggu 2`, ..., rentang tanggal dalam bulan, jumlah hari wajib terisi, total hari wajib berjalan, dan teks detail tanpa hover (`X dari Y hari wajib terisi`), dengan skala jujur `0–100%`.
   - Minggu mendatang (`UPCOMING`) atau tanpa hari wajib berjalan (`NO_REQUIRED_DAYS`) ditampilkan dengan label eksplisit, bukan `0%` kegagalan.

3. **Horizontal Bar Distribusi Tag & Kegiatan (`TagDistributionBarChart`):**
   - Menampilkan maksimal **6 tag teratas** (urut `logCount` menurun, lalu nama menaik), dengan sisa tag digabung menjadi **`Lainnya`** bila ada.
   - Menggunakan warna tag DayDone yang sudah ada dan menampilkan jumlah logbook asli (bukan persentase berjumlah 100%, karena satu logbook dapat memiliki lebih dari satu tag).
   - Menampilkan jumlah logbook tanpa tag (`untaggedLogCount`) bila > 0, serta empty state jelas bila belum ada logbook bertag.

4. **Stacked Bar Komposisi Status Hari Terjadwal (`StatusCompositionBarChart`):**
   - Saat Kalender Magang aktif, membagi seluruh hari dalam irisan bulan terpilih dan periode aktif (termasuk jadwal rencana bulan tersebut) ke **5 kategori saling eksklusif**:
     1. Hari kerja rutin tanpa status khusus
     2. WFH
     3. Hari kerja tambahan
     4. Libur / Cuti / Sakit / Izin
     5. Hari non-kerja rutin tanpa status khusus
   - Total seluruh segmen selalu sama dengan total hari irisan bulan & periode aktif.
   - Bila belum ada periode aktif, menampilkan catatan fallback Senin–Jumat secara ringkas tanpa mengarang status khusus.

## 2. Perluasan Kontrak API (Additive-Only)

`GET /api/v1/logs/stats?month=YYYY-MM` mempertahankan seluruh field lama (`month`, `totalThisMonth`, `totalAllTime`, `loggedDates`) dan menambahkan:

- `tagDistribution`: daftar `{ tagId, name, slug, color, logCount }` pada bulan terpilih (di-scope pengguna login, diurutkan `logCount` menurun lalu `name` menaik).
- `taggedLogCount`: jumlah logbook berbeda pada bulan terpilih yang memiliki minimal 1 tag.
- `untaggedLogCount`: jumlah logbook pada bulan terpilih tanpa tag.

## 3. Fungsi Murni Teruji (`packages/shared/src/recap-visuals.ts`)

- `computeRecapConsistencyDonut(month, today, loggedDates, calendarContext?)`
- `computeRecapWeeklyConsistency(month, today, loggedDates, calendarContext?)`
- `summarizeRecapTagDistribution(tagDistribution, taggedLogCount, untaggedLogCount, maxTopTags = 6)`
- `computeRecapStatusComposition(month, calendarContext?)`

Seluruh fungsi memakai tanggal ISO murni berbasis UTC dan menerima `today` secara eksplisit agar deterministik lintas zona waktu.
