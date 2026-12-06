import type { ExportFormat } from './constants.js';

/** Nama berkas ekspor yang konsisten di API, Web, dan Mobile. */
export function buildExportFileName(
  month: string,
  format: ExportFormat,
): string {
  return `daydone-logbook-${month}.${format}`;
}
