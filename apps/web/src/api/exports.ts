import {
  DEFAULT_EXPORT_TIMEZONE,
  buildExportFileName,
  type ExportFormat,
} from '@daydone/shared';
import { apiFetchResponse } from './client.js';

/**
 * Zona waktu IANA perangkat untuk kolom "Jam" dokumen. Jatuh ke
 * `DEFAULT_EXPORT_TIMEZONE` bila Intl tidak tersedia atau tidak melaporkan zona.
 */
export function getExportTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz || DEFAULT_EXPORT_TIMEZONE;
  } catch {
    return DEFAULT_EXPORT_TIMEZONE;
  }
}

/**
 * Mengambil nama berkas dari header Content-Disposition (`filename*` UTF-8
 * lebih diutamakan daripada `filename`). Hanya nama dasar yang dikembalikan
 * (tanpa path), `null` bila header kosong/tidak berisi nama yang aman.
 */
export function parseContentDispositionFileName(
  header: string | null | undefined,
): string | null {
  if (!header) return null;

  const encoded = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/i.exec(header);
  const quoted = /filename\s*=\s*"([^"]+)"/i.exec(header);
  const bare = /filename\s*=\s*([^;"\s]+)/i.exec(header);

  let raw: string | undefined;
  if (encoded?.[1]) {
    try {
      raw = decodeURIComponent(encoded[1].trim());
    } catch {
      raw = undefined;
    }
  }
  raw ??= quoted?.[1] ?? bare?.[1];
  if (!raw) return null;

  // Buang komponen path & karakter kontrol agar nama berkas tidak bisa menyusup.
  const base = raw.split(/[\\/]/).pop() ?? '';
  // eslint-disable-next-line no-control-regex
  const safe = base.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  return safe && safe !== '.' && safe !== '..' ? safe : null;
}

/** Memicu unduhan Blob lewat anchor sementara; URL objek selalu dicabut. */
export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  try {
    anchor.href = url;
    anchor.download = fileName;
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    // Ditunda satu tick: sebagian browser membatalkan unduhan bila URL
    // dicabut pada tick yang sama dengan klik.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

/**
 * Mengunduh rekap logbook bulanan (GET /logs/export) dan menyimpannya sebagai
 * berkas. Memakai `apiFetchResponse`, jadi token memori, refresh single-flight
 * saat 401, dan `ApiError` berbahasa Indonesia berlaku sama seperti `apiFetch`.
 *
 * @returns nama berkas yang dipakai
 */
export async function downloadMonthlyExport(
  month: string,
  format: ExportFormat,
): Promise<string> {
  const query = new URLSearchParams({
    month,
    format,
    tz: getExportTimeZone(),
  });

  const res = await apiFetchResponse(`/logs/export?${query.toString()}`);
  const blob = await res.blob();
  const fileName =
    parseContentDispositionFileName(res.headers.get('Content-Disposition')) ??
    buildExportFileName(month, format);

  triggerBlobDownload(blob, fileName);
  return fileName;
}
