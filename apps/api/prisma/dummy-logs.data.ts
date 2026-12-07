import type { TagColor } from '@daydone/shared';

export interface StarterTag {
  name: string;
  color: TagColor;
  keywords: string[];
}

/** 5 tag starter IT dengan kata kunci Indonesia/Inggris, warna pastel FigCraft. */
export const STARTER_TAGS: readonly StarterTag[] = [
  {
    name: 'Fix Bug',
    color: 'amber',
    keywords: [
      'fix', 'bug', 'bugfix', 'hotfix', 'debug', 'error',
      'perbaiki', 'memperbaiki', 'perbaikan',
    ],
  },
  {
    name: 'Feature',
    color: 'periwinkle',
    keywords: [
      'fitur', 'feature', 'implementasi', 'mengimplementasikan',
      'membuat', 'menambahkan', 'endpoint', 'integrasi',
    ],
  },
  {
    name: 'Meeting',
    color: 'sky',
    keywords: [
      'rapat', 'meeting', 'standup', 'daily', 'sprint planning',
      'diskusi', 'sinkronisasi',
    ],
  },
  {
    name: 'Review',
    color: 'lilac',
    keywords: [
      'review', 'code review', 'pull request', 'pr', 'merge',
      'mereview', 'menelaah',
    ],
  },
  {
    name: 'Docs',
    color: 'emerald',
    keywords: [
      'dokumentasi', 'docs', 'readme', 'dokumen', 'mendokumentasikan',
      'menulis panduan', 'changelog',
    ],
  },
];

export const SUBJECTS: readonly string[] = [
  'modul autentikasi', 'halaman dashboard', 'endpoint laporan', 'form pendaftaran',
  'layanan notifikasi', 'skema database', 'komponen tabel data', 'pipeline CI',
  'fitur pencarian', 'halaman profil pengguna', 'API pembayaran', 'cache query',
];

export const ACTIVITIES: readonly ((subject: string) => string)[] = [
  (s) => `Mengimplementasikan ${s} sesuai desain, termasuk validasi input dan penanganan error.`,
  (s) => `Menambahkan fitur baru pada ${s} lalu menulis unit test untuk kasus batas.`,
  (s) => `Memperbaiki bug pada ${s} yang menyebabkan data tidak tersimpan dengan benar.`,
  (s) => `Fix bug tampilan pada ${s} di layar kecil dan memastikan tidak ada regresi.`,
  (s) => `Debug error pada ${s} dari log staging, lalu menyiapkan hotfix kecil.`,
  (s) => `Rapat standup pagi dan diskusi teknis tentang ${s} bersama mentor.`,
  (s) => `Meeting sprint planning, membagi tugas untuk pengembangan ${s}.`,
  (s) => `Code review pull request rekan pada ${s} dan memberi catatan perbaikan.`,
  (s) => `Review PR untuk ${s}, lalu merge setelah semua pengecekan lolos.`,
  (s) => `Menulis dokumentasi penggunaan ${s} dan memperbarui README proyek.`,
  (s) => `Mendokumentasikan alur ${s} serta menambahkan contoh request di panduan API.`,
  (s) => `Refactor ${s} agar lebih mudah diuji, lalu review hasilnya bersama mentor.`,
  (s) => `Membuat data uji dan skenario pengujian manual untuk ${s}.`,
  (s) => `Mempelajari arsitektur ${s}, lalu menulis dokumentasi catatan teknis untuk tim.`,
];
