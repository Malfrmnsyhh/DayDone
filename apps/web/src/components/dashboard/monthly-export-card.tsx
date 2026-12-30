import type { ExportFormat } from '@daydone/shared';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../../api/api-error.js';
import { downloadMonthlyExport } from '../../api/exports.js';
import {
  formatMonthYearIndonesian,
  getCurrentLocalMonthString,
  getTodayLocalDateString,
  shiftLocalMonthString,
} from '../../lib/date.js';
import { Button } from '../ui/button.js';
import { Card } from '../ui/card.js';

const FORMAT_LABELS: Record<ExportFormat, string> = {
  pdf: 'PDF',
  docx: 'DOCX',
};

function getExportErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof TypeError) {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.';
  }
  return 'Gagal mengunduh rekap. Silakan coba lagi.';
}

/**
 * Ekspor rekap logbook satu bulan sebagai PDF atau DOCX (Fase E2).
 * Bulan dapat dimundurkan bebas, tetapi tidak melewati bulan lokal berjalan.
 */
export function MonthlyExportCard() {
  const currentMonth = getCurrentLocalMonthString(getTodayLocalDateString());
  const [month, setMonth] = useState(currentMonth);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Guard sinkron: state React baru terbaca setelah render, ref langsung.
  const isExportingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const isExporting = exportingFormat !== null;
  const isAtCurrentMonth = month >= currentMonth;

  const handleShiftMonth = useCallback((delta: number) => {
    if (isExportingRef.current) return;
    setMonth((prev) => shiftLocalMonthString(prev, delta));
    setErrorMessage(null);
  }, []);

  const handleExport = useCallback(
    async (format: ExportFormat) => {
      if (isExportingRef.current) return;
      isExportingRef.current = true;
      setExportingFormat(format);
      setErrorMessage(null);

      try {
        await downloadMonthlyExport(month, format);
      } catch (error) {
        if (isMountedRef.current) {
          setErrorMessage(getExportErrorMessage(error));
        }
      } finally {
        isExportingRef.current = false;
        if (isMountedRef.current) {
          setExportingFormat(null);
        }
      }
    },
    [month],
  );

  const monthLabel = formatMonthYearIndonesian(month);

  return (
    <section aria-labelledby="monthly-export-heading" aria-busy={isExporting}>
      <Card variant="white" radius="bento" className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ds-md border border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink"
          >
            <FileDown className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2
              id="monthly-export-heading"
              className="font-display text-base font-bold text-primary"
            >
              Ekspor Rekap Bulanan
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Unduh log kegiatan satu bulan sebagai dokumen PDF atau Word.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Pilih bulan ekspor"
            className="flex items-center gap-2"
          >
            <Button
              variant="secondary"
              size="icon"
              aria-label="Bulan sebelumnya"
              disabled={isExporting}
              onClick={() => handleShiftMonth(-1)}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <span
              aria-live="polite"
              data-testid="export-month-label"
              className="min-w-[8.5rem] text-center font-display text-sm font-bold text-primary tabular-nums"
            >
              {monthLabel}
            </span>
            <Button
              variant="secondary"
              size="icon"
              aria-label="Bulan berikutnya"
              disabled={isExporting || isAtCurrentMonth}
              onClick={() => handleShiftMonth(1)}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['pdf', 'docx'] as const).map((format) => {
              const isThisExporting = exportingFormat === format;
              return (
                <Button
                  key={format}
                  variant={format === 'pdf' ? 'dark' : 'secondary'}
                  size="md"
                  disabled={isExporting}
                  aria-label={`Unduh rekap ${monthLabel} sebagai ${FORMAT_LABELS[format]}`}
                  onClick={() => void handleExport(format)}
                >
                  {isThisExporting ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Menyiapkan {FORMAT_LABELS[format]}...</span>
                    </>
                  ) : (
                    <>
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      <span>Unduh {FORMAT_LABELS[format]}</span>
                    </>
                  )}
                </Button>
              );
            })}
          </div>
        </div>

        {errorMessage && (
          <Card
            role="alert"
            variant="danger"
            radius="md"
            className="flex items-start justify-between gap-3 px-4 py-3 text-sm"
          >
            <span className="flex items-start gap-2 font-medium text-danger-ink">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </span>
            <Button
              variant="danger-soft"
              size="icon"
              className="h-8 w-8 min-h-0 shrink-0"
              aria-label="Tutup pesan error"
              onClick={() => setErrorMessage(null)}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Card>
        )}
      </Card>
    </section>
  );
}
