import { Calendar, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLogStats } from '../api/logs.js';
import { MonthStatsCard } from '../components/dashboard/month-stats-card.js';
import { MonthlyExportCard } from '../components/dashboard/monthly-export-card.js';
import { DriveBanner } from '../components/drive/drive-banner.js';
import { Button, buttonVariants } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import {
  formatMonthYearIndonesian,
  getCurrentLocalMonthString,
  getTodayLocalDateString,
  isValidLocalMonthString,
  shiftLocalMonthString,
} from '../lib/date.js';

export function RecapPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const today = getTodayLocalDateString();
  const currentMonth = getCurrentLocalMonthString(today);

  const rawMonth = searchParams.get('month') || '';
  const selectedMonth =
    isValidLocalMonthString(rawMonth) && rawMonth <= currentMonth
      ? rawMonth
      : currentMonth;
  const isAtCurrentMonth = selectedMonth >= currentMonth;

  // Berbagi cache TanStack Query ['logs', 'stats', selectedMonth] dengan MonthStatsCard
  const { data: stats, isLoading: isStatsLoading } = useLogStats(selectedMonth);

  const setMonthInUrl = useCallback(
    (nextMonth: string) => {
      if (!isValidLocalMonthString(nextMonth) || nextMonth > currentMonth) {
        return;
      }
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (nextMonth === currentMonth) {
          next.delete('month');
        } else {
          next.set('month', nextMonth);
        }
        return next;
      });
    },
    [currentMonth, setSearchParams],
  );

  const handleShiftMonth = useCallback(
    (delta: number) => {
      setMonthInUrl(shiftLocalMonthString(selectedMonth, delta));
    },
    [selectedMonth, setMonthInUrl],
  );

  const monthLabel = formatMonthYearIndonesian(selectedMonth);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
            Rekap Bulanan
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Tinjau kehadiran harian, lengkapi hari kerja kosong, dan ekspor laporan
            PDF/DOCX per bulan.
          </p>
        </div>

        <Link
          to="/logs/new"
          className={buttonVariants({
            variant: 'dark',
            size: 'md',
            className: 'self-start sm:self-auto',
          })}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Catat Logbook</span>
        </Link>
      </header>

      <DriveBanner />

      {/* Pemilih Bulan Bersama (tersinkron ke ?month=YYYY-MM untuk statistik & ekspor) */}
      <Card
        variant="white"
        radius="bento"
        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
      >
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ds-md border border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink"
          >
            <Calendar className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-semibold text-muted">Periode Rekap</p>
            <p
              aria-live="polite"
              data-testid="recap-month-label"
              className="font-display text-base font-bold text-primary tabular-nums"
            >
              {monthLabel}
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Pilih bulan rekap"
          className="flex flex-wrap items-center gap-2"
        >
          <Button
            variant="secondary"
            size="icon"
            aria-label="Bulan sebelumnya"
            onClick={() => handleShiftMonth(-1)}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>

          <Button
            variant="secondary"
            size="icon"
            aria-label="Bulan berikutnya"
            disabled={isAtCurrentMonth}
            onClick={() => handleShiftMonth(1)}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>

          {!isAtCurrentMonth && (
            <Button
              variant="soft-periwinkle"
              size="sm"
              onClick={() => setMonthInUrl(currentMonth)}
            >
              Bulan Ini
            </Button>
          )}
        </div>
      </Card>

      {/* Statistik + Kalender Kehadiran + Daftar Hari Kerja Kosong */}
      <MonthStatsCard month={selectedMonth} showCalendar />

      {/* Ekspor PDF / DOCX dengan jumlah data & proteksi bulan kosong */}
      <MonthlyExportCard
        month={selectedMonth}
        onMonthChange={setMonthInUrl}
        logCount={stats?.totalThisMonth}
        isCountLoading={isStatsLoading}
        hideMonthPicker
      />
    </div>
  );
}
