import type { ExportFormat } from '@daydone/shared';
import { fromDbDate } from '../common/date.js';
import type {
  ExportDocumentModel,
  ExportLogSource,
  ExportRow,
} from './export.types.js';

export const EMPTY_MONTH_MESSAGE = 'Belum ada catatan logbook pada bulan ini.';

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAY_NAMES = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

/** '2026-11' -> 'November 2026' */
export function formatMonthLabel(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return `${MONTH_NAMES[monthNumber - 1]} ${year}`;
}

/** Date @db.Date (00:00 UTC) -> 'Senin'. UTC-safe, tidak bergeser zona waktu. */
export function formatDayName(date: Date): string {
  return DAY_NAMES[date.getUTCDay()];
}

/** Date @db.Date (00:00 UTC) -> '2 November 2026'. */
export function formatDateLabel(date: Date): string {
  const [year, month, day] = fromDbDate(date).split('-').map(Number);
  return `${day} ${MONTH_NAMES[month - 1]} ${year}`;
}

/** Instant UTC -> 'HH:mm' pada zona waktu IANA `tz` (24 jam, tanpa '24:xx'). */
export function formatTimeLabel(instant: Date, tz: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '00';
  return `${get('hour')}:${get('minute')}`;
}

export function formatPhotoLabel(count: number): string {
  return count > 0 ? `${count} foto` : '-';
}

/**
 * Menormalkan teks deskripsi: CRLF/CR -> LF, tab -> spasi, dan membuang
 * karakter kontrol (tidak valid di XML DOCX, tidak tercetak di PDF).
 */
export function sanitizeDescription(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '');
}

export function buildExportFileName(
  month: string,
  format: ExportFormat,
): string {
  return `daydone-logbook-${month}.${format}`;
}

export function toExportRow(
  source: ExportLogSource,
  index: number,
  tz: string,
): ExportRow {
  return {
    no: index + 1,
    day: formatDayName(source.date),
    date: formatDateLabel(source.date),
    time: formatTimeLabel(source.createdAt, tz),
    description: sanitizeDescription(source.description),
    photos: formatPhotoLabel(source._count.attachments),
  };
}

export function buildExportDocumentModel(input: {
  month: string;
  userName: string;
  tz: string;
  logs: ExportLogSource[];
}): ExportDocumentModel {
  return {
    title: `Log Kegiatan — ${formatMonthLabel(input.month)}`,
    subtitle: `${input.userName} · ${input.logs.length} entri logbook`,
    rows: input.logs.map((log, index) => toExportRow(log, index, input.tz)),
    emptyMessage: EMPTY_MONTH_MESSAGE,
  };
}
