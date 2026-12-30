import type { ExportFormat } from '@daydone/shared';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileDown,
  FileText,
  Info,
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

export interface MonthlyExportCardProps {
  /** Bulan terkontrol (YYYY-MM) dari halaman Rekap; bila kosong memakai state internal. */
  month?: string;
  /** Handler saat bulan diganti dari dalam kartu (mode terkontrol). */
  onMonthChange?: (nextMonth: string) => void;
  /** Jumlah logbook pada bulan terpilih. Bila 0, ekspor dinonaktifkan agar tidak mengunduh dokumen kosong diam-diam. */
  logCount?: number;
  /** Status loading statistik bulan terpilih. */
  isCountLoading?: boolean;
  /** Sembunyikan pemilih bulan internal bila halaman induk sudah memiliki pemilih bulan bersama. */
  hideMonthPicker?: boolean;
}

/**
 * Ekspor rekap logbook satu bulan sebagai PDF atau DOCX (Fase E2).
 * Bulan dapat dimundurkan bebas, tetapi tidak melewati bulan lokal berjalan.
 */
export function MonthlyExportCard({
  month: controlledMonth,
  onMonthChange,
  logCount,
  isCountLoading = false,
  hideMonthPicker = false,
}: MonthlyExportCardProps = {}) {
  const currentMonth = getCurrentLocalMonthString(getTodayLocalDateString());
  const [internalMonth, setInternalMonth] = useState(currentMonth);
  const month = controlledMonth ?? internalMonth;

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

  // Bersihkan pesan error bila bulan terkontrol berubah dari luar
  useEffect(() => {
    setErrorMessage(null);
  }, [month]);

  const isExporting = exportingFormat !== null;
  const isAtCurrentMonth = month >= currentMonth;
  const isEmptyMonth =
    !isCountLoading && typeof logCount === 'number' && logCount === 0;
  const isActionDisabled = isExporting || isCountLoading || isEmptyMonth;

  const handleShiftMonth = useCallback(
    (delta: number) => {
      if (isExportingRef.current) return;
      const nextMonth = shiftLocalMonthString(month, delta);
      if (nextMonth > currentMonth) return;
      if (onMonthChange) {
        onMonthChange(nextMonth);
      } else {
        setInternalMonth(nextMonth);
      }
      setErrorMessage(null);
    },
    [month, currentMonth, onMonthChange],
  );

  const handleExport = useCallback(
    async (format: ExportFormat) => {
      if (isExportingRef.current || isActionDisabled) return;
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
    [month, isActionDisabled],
  );

  const monthLabel = formatMonthYearIndonesian(month);

  return (
    <section aria-labelledby="monthly-export-heading" aria-busy={isExporting}>
      <Card variant="white" radius="bento" className="space-y-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ds-md border border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink"
          >
            <FileDown className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id="monthly-export-heading"
              className="font-display text-base font-bold text-primary"
            >
              Ekspor Rekap Bulanan
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {isCountLoading
                ? `Memeriksa jumlah logbook ${monthLabel}...`
                : typeof logCount === 'number'
                  ? logCount > 0
                    ? `${logCount} logbook ${monthLabel} akan diekspor sebagai dokumen PDF atau Word.`
                    : `Belum ada logbook pada ${monthLabel} untuk diekspor.`
                  : 'Unduh log kegiatan satu bulan sebagai dokumen PDF atau Word.'}
            </p>
          </div>
        </div>

        {isEmptyMonth && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-ds-md border border-warning-border bg-warning-bg px-4 py-3 text-xs font-medium text-warning-ink"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning-solid" aria-hidden="true" />
            <span>
              Tidak ada catatan pada <strong>{monthLabel}</strong>. Tombol ekspor
              dinonaktifkan agar tidak mengunduh dokumen kosong — pilih bulan lain atau
              tulis logbook terlebih dahulu.
            </span>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {!hideMonthPicker ? (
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
          ) : (
            <p className="text-xs font-semibold text-secondary tabular-nums">
              Periode ekspor:{' '}
              <span data-testid="export-month-label" className="text-primary">
                {monthLabel}
              </span>
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {(['pdf', 'docx'] as const).map((format) => {
              const isThisExporting = exportingFormat === format;
              return (
                <Button
                  key={format}
                  variant={format === 'pdf' ? 'dark' : 'secondary'}
                  size="md"
                  disabled={isActionDisabled}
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
