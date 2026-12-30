import { CalendarX2, CheckCircle2, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLogStats } from '../../api/logs.js';
import {
  calculateLogStreak,
  formatDateIndonesian,
  getCurrentLocalMonthString,
  getMissingWeekdays,
  getTodayLocalDateString,
} from '../../lib/date.js';
import { Badge } from '../ui/badge.js';
import { Button } from '../ui/button.js';
import { Card, type CardVariant } from '../ui/card.js';

function formatMonthIndonesian(month: string): string {
  return formatDateIndonesian(`${month}-01`, { month: 'long', year: 'numeric' });
}

function BentoStatTile({
  value,
  label,
  chip,
  hint,
  variant,
}: {
  value: number;
  label: string;
  chip: string;
  hint?: string;
  variant: Extract<CardVariant, 'amber' | 'sky' | 'lilac'>;
}) {
  return (
    <Card
      variant={variant}
      radius="bento"
      className="flex flex-col justify-between p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <Badge variant="glass" className="px-2.5 py-0.5 text-[11px]">
          {chip}
        </Badge>
      </div>
      <div className="mt-3">
        <dd className="font-display text-3xl font-bold leading-none tabular-nums">
          {value}
        </dd>
        <dt className="mt-1.5 text-xs font-semibold opacity-95">
          {label}
        </dt>
        {hint && (
          <p className="mt-1 text-[11px] font-medium opacity-85">
            {hint}
          </p>
        )}
      </div>
    </Card>
  );
}

function StatsSkeleton() {
  return (
    <div
      className="grid animate-pulse grid-cols-1 gap-4 sm:grid-cols-3"
      aria-hidden="true"
      data-testid="month-stats-skeleton"
    >
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-[124px] rounded-bento border border-border-subtle bg-surface-subtle"
        />
      ))}
    </div>
  );
}

/**
 * Ringkasan bulan berjalan (FR-13) dalam format 3 kartu Pastel Bento:
 * jumlah logbook bulan ini (Amber), total seluruh waktu (Sky),
 * dan hari kerja (Sen–Jum) yang belum diisi sampai hari ini (Lilac).
 * Hari kosong dihitung di client dari `loggedDates` memakai tanggal lokal perangkat.
 */
export function MonthStatsCard() {
  const today = getTodayLocalDateString();
  const month = getCurrentLocalMonthString(today);
  const { data, isLoading, isError, refetch } = useLogStats(month);

  const loggedDates = data?.loggedDates ?? [];
  const missingDays = data ? getMissingWeekdays(month, loggedDates, today) : [];
  const streakDays = data ? calculateLogStreak(loggedDates, today) : 0;

  return (
    <section
      aria-labelledby="month-stats-heading"
      aria-busy={isLoading}
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="month-stats-heading"
          className="font-display text-base font-bold text-primary"
        >
          Ringkasan {formatMonthIndonesian(month)}
        </h2>
        {data && streakDays > 0 && (
          <Badge variant="periwinkle" className="tabular-nums">
            Streak aktif {streakDays} hari
          </Badge>
        )}
      </div>

      {isLoading && <StatsSkeleton />}

      {isError && (
        <Card
          role="alert"
          variant="danger"
          radius="bento"
          className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm"
        >
          <span className="font-medium text-danger-ink">
            Gagal memuat ringkasan statistik logbook.
          </span>
          <Button variant="danger" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat Ulang Ringkasan</span>
          </Button>
        </Card>
      )}

      {data && (
        <>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <BentoStatTile
              variant="amber"
              chip="Bulan Ini"
              value={data.totalThisMonth}
              label="Logbook bulan ini"
              hint={`Periode ${formatMonthIndonesian(month)}`}
            />
            <BentoStatTile
              variant="sky"
              chip="Akumulasi"
              value={data.totalAllTime}
              label="Total logbook"
              hint={
                streakDays > 0
                  ? `Konsisten ${streakDays} hari kerja beruntun`
                  : 'Seluruh entri tersimpan aman'
              }
            />
            <BentoStatTile
              variant="lilac"
              chip="Pelacak Hari Kerja"
              value={missingDays.length}
              label="Hari kerja (Sen–Jum) tanpa logbook"
              hint={
                missingDays.length > 0
                  ? 'Klik tanggal di bawah untuk isi susulan'
                  : 'Target hari kerja terpenuhi'
              }
            />
          </dl>

          {missingDays.length > 0 ? (
            <Card variant="white" radius="bento" className="p-4 sm:p-5">
              <p className="flex items-center gap-2 text-xs font-semibold text-primary">
                <CalendarX2
                  className="h-4 w-4 shrink-0 text-warning-solid"
                  aria-hidden="true"
                />
                <span>Belum diisi — pilih tanggal untuk menulis logbook:</span>
              </p>
              <ul
                className="mt-3 flex flex-wrap gap-2"
                aria-label="Hari kerja tanpa logbook"
              >
                {missingDays.map((date) => (
                  <li key={date}>
                    <Link
                      to={`/logs/new?date=${date}`}
                      aria-label={`Tulis logbook untuk ${formatDateIndonesian(date)}`}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-pill border border-dashed border-warning-border bg-warning-bg px-3.5 py-1.5 text-xs font-semibold text-warning-ink transition hover:border-solid hover:border-warning-solid hover:opacity-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                    >
                      <span aria-hidden="true" className="text-warning-solid">
                        +
                      </span>
                      <span>
                        {formatDateIndonesian(date, {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <div className="flex items-center gap-2.5 rounded-ds-md border border-success-border bg-success-bg px-4 py-3 text-xs font-semibold text-success-ink">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-success-solid"
                aria-hidden="true"
              />
              <span>
                Semua hari kerja bulan ini sudah tercatat sampai hari ini.
              </span>
            </div>
          )}
        </>
      )}
    </section>
  );
}
