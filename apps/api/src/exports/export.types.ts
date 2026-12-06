import type { ExportFormat } from '@daydone/shared';

/** Data mentah satu logbook dari database (subset kolom yang dibutuhkan). */
export interface ExportLogSource {
  date: Date; // @db.Date, 00:00 UTC
  description: string;
  createdAt: Date;
  _count: { attachments: number };
}

export interface ExportRow {
  no: number;
  day: string; // 'Senin'
  date: string; // '2 November 2026'
  time: string; // 'HH:mm' pada zona waktu tz
  description: string; // teks murni, baris baru '\n' terjaga
  photos: string; // '3 foto' | '-'
}

export interface ExportDocumentModel {
  title: string; // 'Log Kegiatan — November 2026'
  subtitle: string; // '<nama> · <n> entri logbook'
  rows: ExportRow[];
  emptyMessage: string;
}

export interface ExportFile {
  buffer: Buffer;
  format: ExportFormat;
  contentType: string;
  fileName: string;
}
