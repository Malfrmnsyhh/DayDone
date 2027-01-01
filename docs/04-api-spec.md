# 04 — Spesifikasi REST API

## 1. Konvensi umum

| Hal | Aturan |
|---|---|
| Base URL | `https://<host>/api/v1` (lokal: `http://localhost:3000/api/v1`) |
| Format | JSON (`Content-Type: application/json`), kecuali unggah file (`multipart/form-data`) |
| Autentikasi | `Authorization: Bearer <accessToken>` untuk semua endpoint kecuali yang bertanda **Publik** |
| Tanggal logbook | String `YYYY-MM-DD` |
| Timestamp | ISO 8601 UTC, contoh `2026-11-02T08:15:30.000Z` |
| ID | UUID v4 |
| Penamaan field | camelCase |
| Data milik pengguna lain | Selalu dibalas `404` |

### Format error

Mengikuti bentuk bawaan NestJS, ditambah `code` untuk error domain yang perlu ditangani client secara khusus:

```json
{
  "statusCode": 409,
  "error": "Conflict",
  "message": "Logbook untuk tanggal 2026-11-02 sudah ada",
  "code": "LOG_DATE_CONFLICT"
}
```

Error validasi (`400`) mengembalikan `message` berupa array:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": ["description: Deskripsi wajib diisi"]
}
```

### Daftar kode error

| `code` | Status | Arti | Tindakan client |
|---|---|---|---|
| `LOG_DATE_CONFLICT` | 409 | Tanggal sudah punya logbook | Tawarkan membuka logbook yang ada (`existingLogId` disertakan) |
| `ATTACHMENT_LIMIT_REACHED` | 409 | Sudah 5 foto | Beri tahu batas |
| `UNSUPPORTED_FILE_TYPE` | 415 | Bukan JPEG/PNG/WebP atau gambar rusak | Minta file lain |
| `FILE_TOO_LARGE` | 413 | > 10 MB | Kompres lalu ulangi |
| `DRIVE_NOT_CONNECTED` | 409 | Pengguna belum memberi izin Drive | Tampilkan tombol hubungkan Drive |
| `DRIVE_RECONNECT_REQUIRED` | 409 | Akses Drive dicabut/kedaluwarsa | Tampilkan tombol hubungkan ulang |
| `DRIVE_STORAGE_FULL` | 507 | Drive pengguna penuh | Beri tahu pengguna |
| `DRIVE_UNAVAILABLE` | 502 | Error dari Google | Coba lagi nanti |
| `GOOGLE_AUTH_FAILED` | 401 | Code tidak valid/kedaluwarsa | Ulangi login |
| `SESSION_EXPIRED` | 401 | Token akses atau refresh token tidak valid / kedaluwarsa | Arahkan ke login |
| `TAG_NAME_CONFLICT` | 409 | Slug tag sudah dipakai tag lain milik pengguna yang sama | Minta nama lain |
| `TAG_LIMIT_REACHED` | 409 | Pengguna sudah punya 30 tag | Minta hapus tag yang tidak dipakai |
| `TAG_NOT_FOUND` | 404 | Tag tidak ada atau bukan milik pengguna (termasuk `tagIds` pada logbook) | Muat ulang daftar tag |
| `SCHEDULE_EVENT_NOT_FOUND` | 404 | Jadwal kegiatan tidak ada atau bukan milik pengguna | Muat ulang daftar jadwal |
| `SCHEDULE_TAG_NOT_FOUND` | 404 | Satu atau lebih `tagIds` jadwal tidak ada atau bukan milik pengguna | Muat ulang daftar tag |

### Paginasi

Query `page` (mulai 1, default 1) dan `limit` (1–100, default 20). Response daftar:

```json
{
  "data": [],
  "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 }
}
```

### Rate limit

Default 100 request/menit per IP. Endpoint `/auth/*` 10 request/menit per IP. Unggah 30 request/menit per pengguna. Melebihi batas → `429`.

---

## 2. Health

### `GET /health` — Publik

```json
{ "status": "ok", "database": "up", "timestamp": "2026-11-02T08:00:00.000Z" }
```

Bila database tidak terjangkau: `503` dengan `"database": "down"`.

---

## 3. Auth

### `POST /auth/google` — Publik

Menukar authorization code Google dengan sesi DayDone.

Request:

```json
{
  "code": "4/0AeanS0...",
  "platform": "WEB",
  "redirectUri": "postmessage"
}
```

| Field | Tipe | Keterangan |
|---|---|---|
| `code` | string, wajib | Authorization code dari Google |
| `platform` | `"WEB"` \| `"MOBILE"`, wajib | Menentukan OAuth client dan cara pengiriman refresh token |
| `redirectUri` | string, opsional | Harus sama dengan yang dipakai client saat meminta code. Web (popup GIS): `"postmessage"`. Mobile (serverAuthCode): kosongkan |

Response `200`:

```json
{
  "accessToken": "eyJhbGciOi...",
  "accessTokenExpiresAt": "2026-11-02T08:15:00.000Z",
  "refreshToken": "dG9rZW4...",
  "user": {
    "id": "8f1c...",
    "email": "rina@gmail.com",
    "name": "Rina",
    "avatarUrl": "https://lh3.googleusercontent.com/...",
    "driveStatus": "CONNECTED"
  }
}
```

- Untuk `platform: "WEB"`, `refreshToken` **tidak** ada di body; dikirim sebagai cookie `daydone_rt` (`HttpOnly; Secure; Path=/api/v1/auth`).
- Untuk `platform: "MOBILE"`, `refreshToken` ada di body dan disimpan client di secure storage.

Error: `400` (body tidak valid), `401 GOOGLE_AUTH_FAILED`.

### `POST /auth/refresh` — Publik

Request (mobile): `{ "refreshToken": "dG9rZW4..." }`. Web: body kosong, token dibaca dari cookie; request web wajib menyertakan header `X-Requested-With: daydone-web` (proteksi CSRF).

Response `200`: sama dengan `/auth/google` tanpa field `user`. Refresh token lama langsung tidak berlaku (rotasi).

Error: `401 SESSION_EXPIRED`.

### `POST /auth/logout` — Publik

Mencabut sesi saat ini berdasarkan refresh token (bisa dilakukan meski access token kedaluwarsa). Mobile mengirim `{ "refreshToken": "..." }`; web memakai cookie dan cookie dihapus dengan atribut path/sameSite/secure yang sama. Request web wajib menyertakan header `X-Requested-With: daydone-web`. Response `204`.

### `GET /auth/me`

Response `200`: objek `user` seperti di atas.

---

## 4. Users

### `DELETE /users/me`

Menghapus akun dan semua data. Request: `{ "confirm": "HAPUS" }`.

Proses: cabut token Google → hapus user (cascade ke sesi, logbook, lampiran). File di Drive tidak dihapus. Response `204`.

---

## 5. Logs

### Objek `Log`

```json
{
  "id": "3b2a...",
  "date": "2026-11-02",
  "description": "Menyiapkan project NestJS dan membuat endpoint CRUD logbook.",
  "attachments": [
    {
      "id": "a91d...",
      "fileName": "2026-11-02_a91d.jpg",
      "mimeType": "image/jpeg",
      "sizeBytes": 412345,
      "width": 2048,
      "height": 1536,
      "position": 0,
      "url": "https://api.../api/v1/attachments/a91d.../content?token=...",
      "urlExpiresAt": "2026-11-02T08:20:00.000Z"
    }
  ],
  "tags": [
    { "id": "7c1e...", "name": "Fix Bug", "slug": "fix-bug", "color": "amber" }
  ],
  "createdAt": "2026-11-02T08:00:00.000Z",
  "updatedAt": "2026-11-02T08:00:00.000Z"
}
```

`url` bisa `null` bila Drive pengguna sedang `NEEDS_RECONNECT`. `tags` selalu ada (array kosong bila tanpa tag), diurutkan menurut nama tag.

### `GET /logs`

Query:

| Param | Tipe | Keterangan |
|---|---|---|
| `from` | `YYYY-MM-DD`, opsional | Tanggal awal (inklusif) |
| `to` | `YYYY-MM-DD`, opsional | Tanggal akhir (inklusif). Bila `from` dan `to` ada, `from ≤ to` |
| `search` | string, opsional, 1–100 karakter | Cari di deskripsi, tidak peka huruf besar/kecil |
| `tagId` | UUID, opsional | Hanya logbook yang bertag ini; kombinatif dengan `search`, `from`, `to`, dan paginasi. `400` bila bukan UUID. `tagId` milik pengguna lain/tidak ada menghasilkan `200` dengan daftar kosong (endpoint koleksi) |
| `page`, `limit` | angka | Lihat paginasi |

Urutan: `date` menurun. Response `200` berbentuk daftar terpaginasi berisi objek `Log` dengan `attachments` diringkas: hanya lampiran pertama yang punya `url` (sebagai thumbnail), sisanya `url: null`, ditambah `attachmentCount`.

Setiap item daftar juga memuat dua field ringkas untuk kartu di client:

| Field | Keterangan |
|---|---|
| `descriptionSnippet` | `description` yang di-trim, dipotong 200 karakter + `…` bila lebih panjang |
| `firstAttachmentThumbnailUrl` | `url` lampiran pertama (signed URL), atau `null` bila tanpa lampiran / Drive `NEEDS_RECONNECT` |

### `GET /logs/:id`

Response `200`: objek `Log` lengkap. `404` bila tidak ada atau bukan milik pengguna.

### `GET /logs/by-date/:date`

Mengambil logbook pada tanggal tertentu. Dipakai client untuk mengecek "apakah hari ini sudah diisi". `404` bila belum ada.

### `GET /logs/stats`

Mengambil ringkasan statistik logbook bulanan dan total seluruh waktu milik pengguna.

Query:

| Param | Tipe | Keterangan |
|---|---|---|
| `month` | string, wajib | Format `YYYY-MM` (contoh: `2026-11`) |

Response `200`:

```json
{
  "month": "2026-11",
  "totalThisMonth": 12,
  "totalAllTime": 45,
  "loggedDates": ["2026-11-01", "2026-11-03", "2026-11-05"],
  "tagDistribution": [
    {
      "tagId": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Feature",
      "slug": "feature",
      "color": "periwinkle",
      "logCount": 6
    }
  ],
  "taggedLogCount": 10,
  "untaggedLogCount": 2
}
```

Field tambahan (`tagDistribution`, `taggedLogCount`, `untaggedLogCount`) bersifat aditif dan ter-scope ketat pada pengguna login serta bulan `month`. `tagDistribution` menghitung jumlah logbook berbeda yang memakai tiap tag pada bulan terpilih dan diurutkan deterministik (`logCount` menurun, lalu `name` menaik). Satu logbook dapat memakai lebih dari satu tag.

Error: `400` bila parameter `month` tidak disertakan atau formatnya bukan `YYYY-MM` (misal `2026-13` atau string acak). `401` bila tanpa token atau token kedaluwarsa.

### `GET /logs/export`

Mengunduh rekap logbook satu bulan milik pengguna sebagai berkas PDF atau DOCX. Dokumen dibuat di server (pdfkit / docx, murni JS) dan tidak mengunduh foto dari Drive.

Query:

| Param | Tipe | Keterangan |
|---|---|---|
| `month` | string, wajib | Format `YYYY-MM` (contoh: `2026-11`) |
| `format` | enum, wajib | `pdf` atau `docx` |
| `tz` | string, opsional | Zona waktu IANA untuk kolom `Jam` (default `Asia/Jakarta`; maks. 64 karakter). Offset seperti `+07:00` ditolak |

Response `200` (berkas biner):

| Format | `Content-Type` | `Content-Disposition` |
|---|---|---|
| `pdf` | `application/pdf` | `attachment; filename="daydone-logbook-YYYY-MM.pdf"` |
| `docx` | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | `attachment; filename="daydone-logbook-YYYY-MM.docx"` |

Header tambahan: `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`. `Content-Disposition` terdaftar di CORS `exposedHeaders` agar client web lintas origin bisa membaca nama berkas. Nama berkas dibangun oleh `buildExportFileName(month, format)` di `@daydone/shared` supaya API, Web, dan Mobile memakai nama yang sama.

Isi dokumen:

- Judul `Log Kegiatan — <Bulan Tahun>` (Bahasa Indonesia), sub-baris `<nama pengguna> · <n> entri logbook`.
- Tabel kronologis (`date` naik): `No` | `Hari` | `Tanggal` | `Jam` | `Uraian Kegiatan` | `Foto`. `Jam` = `HH:mm` dari `createdAt` (waktu entri **dibuat**, bukan waktu kegiatan) pada zona waktu `tz`. `Foto` = `"{n} foto"` atau `"-"`.
- Header tabel diulang di setiap halaman; footer `Halaman X dari Y`. Uraian panjang (hingga 5.000 karakter) dibungkus dan, bila melebihi satu halaman PDF, dilanjutkan di halaman berikutnya.
- **Bulan tanpa logbook tetap `200`** (bukan `404`), berisi satu baris `Belum ada catatan logbook pada bulan ini.` Alasan: ini endpoint koleksi, sama seperti `GET /logs` (`data: []`) dan `GET /logs/stats` (`totalThisMonth: 0`); `404` dipakai untuk satu resource yang tidak ada.

Hanya logbook milik pengguna terautentikasi yang disertakan. Rate limit: default 100 request/menit per IP.

Error: `400` bila `month`/`format`/`tz` tidak valid atau hilang, `401` bila tanpa token atau token kedaluwarsa.

### `POST /logs`

Request:

```json
{ "date": "2026-11-02", "description": "Menyiapkan project NestJS." }
```

| Field | Aturan |
|---|---|
| `date` | wajib, `YYYY-MM-DD`, tidak boleh lebih dari 1 hari setelah tanggal server (toleransi zona waktu) |
| `description` | wajib, di-trim, 1–5000 karakter |
| `tagIds` | opsional, array UUID unik, maks. 5. **Tidak dikirim** = auto-tag: tag milik pengguna dicocokkan ke deskripsi (nama tag + `keywords`, batas kata, tidak peka huruf besar/kecil/diakritik, hashtag `#slug`). `[]` = tanpa tag. Berisi = tag eksplisit (semua harus milik pengguna) |

Response `201`: objek `Log` dengan `attachments: []` dan `tags`.

Error `409 LOG_DATE_CONFLICT`, dengan field tambahan `"existingLogId": "..."`. `404 TAG_NOT_FOUND` bila ada `tagIds` yang bukan milik pengguna (logbook tidak dibuat).

### `PATCH /logs/:id`

Request: subset dari `{ date, description, tagIds, autoTag }`, minimal satu field. Response `200`: objek `Log`. Error: `400`, `404`, `409 LOG_DATE_CONFLICT`.

Perilaku tag (relasi diganti dalam satu transaksi dengan perubahan logbook):

| Body | Efek pada tag |
|---|---|
| `tagIds` berisi | Diganti dengan daftar itu (semua harus milik pengguna, bila tidak `404 TAG_NOT_FOUND`) |
| `tagIds: []` tanpa `autoTag` | Semua tag dilepas |
| `autoTag: true` (tanpa `tagIds` berisi) | Dihitung ulang dari deskripsi baru (atau deskripsi tersimpan bila tidak diubah) |
| tidak ada `tagIds`/`autoTag` | Tag lama dipertahankan, walau deskripsi berubah |

`autoTag: true` bersama `tagIds` yang berisi ditolak `400` (ambigu).

### `DELETE /logs/:id`

Menghapus logbook dan semua lampirannya dari database, lalu memindahkan file ke Trash Drive (best-effort: kegagalan Drive dicatat di log, tidak menggagalkan request). Response `204`.

---

## 5b. Tags

Tag kustom milik pengguna untuk mengelompokkan logbook. Semua endpoint ter-scope `userId`; tag milik pengguna lain dibalas `404 TAG_NOT_FOUND`. `slug` = bentuk ternormalisasi `name` (huruf kecil, tanpa diakritik, dipisah `-`) dan unik per pengguna, sehingga `Fix Bug` dan `fix-bug` dianggap sama.

### Objek `Tag`

```json
{
  "id": "7c1e...",
  "name": "Fix Bug",
  "slug": "fix-bug",
  "color": "amber",
  "keywords": ["fix", "bug", "perbaiki"],
  "logCount": 12,
  "createdAt": "2026-11-02T08:00:00.000Z",
  "updatedAt": "2026-11-02T08:00:00.000Z"
}
```

`color` ∈ `periwinkle | amber | sky | lilac | emerald`. Pada objek `Log`, tag hanya berupa ringkasan `{ id, name, slug, color }`.

### `GET /tags`

Daftar tag milik pengguna, urut `name` naik, dengan `logCount` (jumlah logbook yang memakai tag). Response `200`: array `Tag`.

### `POST /tags`

| Field | Aturan |
|---|---|
| `name` | wajib, di-trim, 1–30 karakter, harus memuat minimal satu huruf/angka |
| `color` | opsional, default `periwinkle` |
| `keywords` | opsional, maks. 15 item (1–40 karakter), dinormalkan (huruf kecil, spasi dirapatkan, tanpa duplikat) |

Response `201`: objek `Tag`. Error: `400`, `409 TAG_NAME_CONFLICT` (slug sudah ada), `409 TAG_LIMIT_REACHED` (sudah 30 tag; dicek di dalam transaksi dengan penguncian baris user agar request paralel tidak melampaui batas).

### `PATCH /tags/:id`

Subset dari `{ name, color, keywords }`, minimal satu field. Mengganti `name` menghitung ulang `slug`. Tag pada logbook lama **tidak** ditandai ulang. Response `200`: objek `Tag`. Error: `400`, `404 TAG_NOT_FOUND`, `409 TAG_NAME_CONFLICT`.

### `DELETE /tags/:id`

Menghapus tag saja; relasinya ke logbook ikut terhapus, **logbook tetap utuh**. Response `204`. Error: `404 TAG_NOT_FOUND`.

### Aturan auto-tagging

Dipakai saat `POST /logs` tanpa `tagIds` dan `PATCH /logs/:id` dengan `autoTag: true`. Fungsi murni `matchAutoTags` di `@daydone/shared`:

1. Hashtag `#slug` (juga `#Fix_Bug`, `#fixbug`) diprioritaskan.
2. Nama tag dan `keywords` dicocokkan dengan **batas kata** Unicode, tanpa peka huruf besar/kecil dan diakritik: `fix` tidak cocok dengan `prefix` maupun `fixing` (variasi kata harus ditambahkan sebagai kata kunci terpisah). Spasi dalam frasa cocok dengan spasi ganda atau `-`.
3. Urutan: hashtag, lalu posisi kemunculan pertama di teks, lalu urutan tag. ID unik, maksimal 5 tag per logbook.

---

---

## 5c. Schedule (Jadwal Kegiatan)

Jadwal kegiatan terencana pada tanggal dan jam tertentu milik pengguna, terpisah dari domain Kalender Magang (`calendar`). Semua endpoint memakai JWT guard global dan ter-scope ketat ke `userId`; jadwal milik pengguna lain selalu dibalas `404 SCHEDULE_EVENT_NOT_FOUND`. Jadwal yang saling tumpang tindih **diizinkan** oleh backend (peringatan konflik merupakan tanggung jawab UI tahap berikutnya).

### Objek `ScheduleEvent`

```json
{
  "id": "9f2a...",
  "title": "Daily Standup Tim Backend",
  "description": "Sinkronisasi progres sprint dan blocker API",
  "location": "Google Meet / Ruang Rapat 2",
  "startAt": "2026-11-10T02:00:00.000Z",
  "endAt": "2026-11-10T03:00:00.000Z",
  "timezone": "Asia/Jakarta",
  "allDay": false,
  "status": "SCHEDULED",
  "reminderMinutes": 15,
  "tags": [
    { "id": "3333...", "name": "Backend", "slug": "backend", "color": "amber" }
  ],
  "createdAt": "2026-11-01T08:00:00.000Z",
  "updatedAt": "2026-11-01T08:00:00.000Z"
}
```

- `startAt` dan `endAt` disimpan dan dikembalikan sebagai ISO 8601 UTC (`timestamptz`), sedangkan nama zona waktu IANA pengguna disimpan terpisah di `timezone`.
- `status` ∈ `SCHEDULED | DONE | CANCELLED`.
- `tags` selalu dikembalikan terurut deterministik berdasarkan `name` menaik.

### `GET /schedule/events`

Mengambil daftar jadwal milik pengguna yang **beririsan (overlap)** dengan rentang waktu (`startAt < to` dan `endAt > from`), sehingga jadwal yang melintasi batas minggu/bulan tetap muncul. Diurutkan deterministik berdasarkan `startAt` menaik, lalu `createdAt` menaik, lalu `id` menaik.

| Query Param | Tipe | Aturan |
|---|---|---|
| `from` | string, wajib | ISO 8601 datetime dengan offset/timezone; harus `< to` |
| `to` | string, wajib | ISO 8601 datetime dengan offset/timezone; rentang maksimal **62 hari** dari `from` |
| `status` | enum, opsional | `SCHEDULED` \| `DONE` \| `CANCELLED` |
| `tagId` | UUID, opsional | Filter jadwal yang terhubung dengan tag tertentu |

Response `200`: array `ScheduleEvent`. Error: `400`, `401`.

### `POST /schedule/events`

Membuat jadwal kegiatan baru beserta relasi tag secara transaksional.

| Field | Aturan |
|---|---|
| `title` | wajib, di-trim, 1–120 karakter |
| `description` | opsional, di-trim, nullable, maks. 2.000 karakter; string kosong menjadi `null` |
| `location` | opsional, di-trim, nullable, maks. 200 karakter; string kosong menjadi `null` |
| `startAt`, `endAt` | wajib, ISO 8601 datetime dengan offset/timezone; `endAt > startAt`; durasi maksimal **31 hari** |
| `timezone` | opsional, nama zona waktu IANA valid (mis. `Asia/Jakarta`), default `Asia/Jakarta` (offset mentah seperti `+07:00` ditolak) |
| `allDay` | opsional, boolean, default `false` (frontend tetap mengirim batas `startAt`/`endAt` eksplisit) |
| `tagIds` | opsional, array UUID unik, maks. 10 tag, default `[]` (duplikat ditolak `400`; seluruh tag harus milik pengguna) |
| `reminderMinutes` | opsional, integer nullable `0–10.080` menit (maks. 7 hari; tahap ini hanya disimpan, belum mengirim notifikasi) |

Response `201`: objek `ScheduleEvent`. Error: `400`, `401`, `404 SCHEDULE_TAG_NOT_FOUND` (transaksi di-rollback penuh tanpa data parsial).

### `GET /schedule/events/:id`

Mengambil detail satu jadwal milik pengguna. Response `200`: objek `ScheduleEvent`. Error: `400` (non-UUID), `401`, `404 SCHEDULE_EVENT_NOT_FOUND`.

### `PATCH /schedule/events/:id`

Memperbarui sebagian field jadwal (minimal satu field wajib diisi).

- Bila hanya salah satu dari `startAt` atau `endAt` yang dikirim, server memvalidasi pasangan waktu final terhadap data tersimpan (`endAt > startAt` dan durasi ≤ 31 hari).
- Bila `tagIds` dikirim, seluruh relasi tag lama diganti dalam transaksi yang sama (`[]` menghapus semua tag); bila `tagIds` tidak dikirim, relasi tag lama dipertahankan.

Response `200`: objek `ScheduleEvent`. Error: `400`, `401`, `404 SCHEDULE_EVENT_NOT_FOUND`, `404 SCHEDULE_TAG_NOT_FOUND`.

### `PATCH /schedule/events/:id/status`

Mengubah status jadwal saja. Request: `{ "status": "SCHEDULED" | "DONE" | "CANCELLED" }`.

Response `200`: objek `ScheduleEvent`. Error: `400`, `401`, `404 SCHEDULE_EVENT_NOT_FOUND`.

### `DELETE /schedule/events/:id`

Menghapus jadwal kegiatan beserta seluruh baris pivot di `schedule_event_tags` secara cascade. Response `204`. Error: `400`, `401`, `404 SCHEDULE_EVENT_NOT_FOUND`.

## 6. Attachments

### `POST /logs/:id/attachments`

`multipart/form-data`, field `files` (1–5 file). Total lampiran setelah unggah tidak boleh lebih dari 5.

Batas: ≤ 10 MB per file; `image/jpeg`, `image/png`, `image/webp`. Server memverifikasi isi file dengan mendekodenya (sharp), bukan hanya dari header `Content-Type`.

Pemrosesan: auto-rotate sesuai EXIF orientation → resize sisi terpanjang maks. 2048 px (tidak diperbesar) → hapus semua metadata → simpan sebagai JPEG kualitas 82 (PNG dengan transparansi tetap PNG).

Nama file di Drive: `YYYY-MM-DD_<8 karakter awal id>.jpg`.

Response `201`:

```json
{ "data": [ { "id": "a91d...", "...": "objek attachment seperti di Log" } ] }
```

Bila sebagian file gagal, request dianggap gagal seluruhnya: file yang sudah terunggah dipindahkan ke Trash, dan response error dikembalikan.

Error: `404`, `409 ATTACHMENT_LIMIT_REACHED`, `409 DRIVE_NOT_CONNECTED`, `409 DRIVE_RECONNECT_REQUIRED`, `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_FILE_TYPE`, `502 DRIVE_UNAVAILABLE`, `507 DRIVE_STORAGE_FULL`.

### `GET /attachments/:id/url`

Response `200`:

```json
{ "url": "https://.../attachments/a91d.../content?token=...", "expiresAt": "2026-11-02T08:20:00.000Z" }
```

URL berlaku 5 menit.

### `GET /attachments/:id/content?token=...` — Publik (dilindungi token)

Mengalirkan isi gambar dari Drive. Header: `Content-Type` sesuai file, `Cache-Control: private, max-age=300`, `X-Content-Type-Options: nosniff`.

Error: `401` (token tidak valid/kedaluwarsa), `404`, `409 DRIVE_RECONNECT_REQUIRED`, `502`.

### `DELETE /attachments/:id`

Hapus metadata dan pindahkan file ke Trash Drive. Posisi lampiran lain dirapatkan ulang. Response `204`.

---

## 7. Dokumentasi interaktif

Di lingkungan non-produksi, Swagger UI tersedia di `/api/docs` (dibuat dengan `@nestjs/swagger`, memanfaatkan dukungan Standard Schema untuk schema Zod). Spesifikasi OpenAPI JSON di `/api/docs-json` dipakai untuk membuat client Dart bila mobile memakai Flutter.
