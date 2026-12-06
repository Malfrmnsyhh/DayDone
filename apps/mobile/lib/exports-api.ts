import {
  DEFAULT_EXPORT_TIMEZONE,
  EXPORT_CONTENT_TYPES,
  buildExportFileName,
  type ExportFormat,
} from '@daydone/shared';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { ApiError, apiFetchResponse } from './api-client';

/** Uniform Type Identifier iOS per format (diabaikan Android). */
export const EXPORT_UTIS: Record<ExportFormat, string> = {
  pdf: 'com.adobe.pdf',
  docx: 'org.openxmlformats.wordprocessingml.document',
};

export const SHARING_UNAVAILABLE_MESSAGE =
  'Fitur berbagi berkas tidak tersedia di perangkat ini.';
export const NETWORK_ERROR_MESSAGE =
  'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.';
export const GENERIC_EXPORT_ERROR_MESSAGE =
  'Gagal menyiapkan rekap. Silakan coba lagi.';

/** Error non-API yang pesannya sudah ramah pengguna (mis. share tidak tersedia). */
export class ExportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExportError';
  }
}

/**
 * Zona waktu IANA perangkat untuk kolom "Jam" dokumen. Jatuh ke
 * `DEFAULT_EXPORT_TIMEZONE` bila Intl tidak tersedia atau tidak melaporkan zona
 * (Hermes pada sebagian perangkat).
 */
export function getExportTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz || DEFAULT_EXPORT_TIMEZONE;
  } catch {
    return DEFAULT_EXPORT_TIMEZONE;
  }
}

/** Path endpoint ekspor (relatif terhadap base URL API). */
export function buildExportEndpoint(
  month: string,
  format: ExportFormat,
  tz: string,
): string {
  const query = new URLSearchParams({ month, format, tz });
  return `/logs/export?${query.toString()}`;
}

/** Pesan error ramah Bahasa Indonesia untuk ditampilkan di UI. */
export function getExportErrorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof ExportError) {
    return error.message;
  }
  if (error instanceof TypeError) {
    return NETWORK_ERROR_MESSAGE;
  }
  return GENERIC_EXPORT_ERROR_MESSAGE;
}

export interface ExportMonthlyLogsParams {
  /** Bulan format YYYY-MM. */
  month: string;
  format: ExportFormat;
}

export interface ExportMonthlyLogsResult {
  fileUri: string;
  fileName: string;
}

/**
 * Mengunduh rekap logbook bulanan (GET /logs/export), menyimpannya ke cache
 * aplikasi, lalu membuka share sheet native (buka / simpan ke Files /
 * kirim via WhatsApp & Drive).
 *
 * Unduhan memakai `apiFetchResponse`, jadi token memori, refresh single-flight
 * + retry 401 sekali, dan `ApiError` berbahasa Indonesia berlaku sama seperti
 * `apiFetch`. Berkas baru ditulis SETELAH respons 2xx, sehingga saat error
 * tidak ada berkas sisa yang perlu dibersihkan.
 *
 * ponytail: berkas di cache tidak dihapus setelah share sheet (aplikasi penerima
 * masih membacanya) dan ditimpa pada ekspor berikutnya (nama berkas tetap per
 * bulan+format). Tambahkan pembersihan bila cache mulai menumpuk.
 */
export async function exportMonthlyLogs({
  month,
  format,
}: ExportMonthlyLogsParams): Promise<ExportMonthlyLogsResult> {
  // Cek lebih dulu agar tidak membuang kuota jaringan bila tidak bisa dibagikan.
  if (!(await Sharing.isAvailableAsync())) {
    throw new ExportError(SHARING_UNAVAILABLE_MESSAGE);
  }

  const res = await apiFetchResponse(
    buildExportEndpoint(month, format, getExportTimeZone()),
  );
  const bytes = new Uint8Array(await res.arrayBuffer());

  const fileName = buildExportFileName(month, format);
  const file = new File(Paths.cache, fileName);
  try {
    if (file.exists) {
      file.delete();
    }
    file.create();
    await file.write(bytes);
  } catch (error) {
    try {
      if (file.exists) file.delete();
    } catch {
      // Abaikan: pembersihan best-effort, error asli lebih penting.
    }
    throw error;
  }

  await Sharing.shareAsync(file.uri, {
    mimeType: EXPORT_CONTENT_TYPES[format],
    dialogTitle: `Rekap Logbook ${month}`,
    UTI: EXPORT_UTIS[format],
  });

  return { fileUri: file.uri, fileName };
}
