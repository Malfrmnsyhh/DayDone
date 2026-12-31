import {
  evaluateCalendarDay,
  type CalendarDayStatus,
  type CalendarOverview,
} from '@daydone/shared';
import { CalendarX2, CheckCircle2, RefreshCw } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLogStats } from '../../api/logs.js';
import { cn } from '../../lib/cn.js';
import {
  calculateLogStreak,
  formatDateIndonesian,
  getCurrentLocalMonthString,
  getMissingWeekdays,
  getMonthCalendarCells,
  getTodayLocalDateString,
  parseLocalDate,
} from '../../lib/date.js';
import { CALENDAR_STATUS_VISUAL_META } from '../calendar/calendar-status-meta.js';
import { Badge } from '../ui/badge.js';
import { Button } from '../ui/button.js';
import { Card, type CardVariant } from '../ui/card.js';

const CALENDAR_WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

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
      role="status"
      aria-live="polite"
      aria-label="Memuat ringkasan statistik logbook"
      className="grid animate-pulse grid-cols-1 gap-4 sm:grid-cols-3"
      data-testid="month-stats-skeleton"
    >
      <span className="sr-only">Memuat ringkasan statistik logbook...</span>
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="h-[124px] rounded-bento border border-border-subtle bg-surface-subtle"
        />
      ))}
    </div>
  );
}

export interface MonthStatsCardProps {
  /** Bulan terpilih (YYYY-MM). Default bulan lokal berjalan. */
  month?: string;
  /** Tampilkan grid kalender kehadiran bulanan (dipakai di halaman Rekap). */
  showCalendar?: boolean;
  /** Konteks Kalender Magang opsional; bila null/undefined, fallback Senin–Jumat lama tetap dipakai. */
  calendarOverview?: CalendarOverview | null;
  /** Handler opsional saat pengguna memilih tanggal dalam periode untuk mengelola status khusus. */
  onSelectCalendarDate?: (date: string) => void;
  /** Slot opsional di antara kartu ringkasan dan kalender kehadiran (mis. Visual Produktivitas di Rekap). */
  afterSummarySlot?: ReactNode;
}

/**
 * Ringkasan bulan (FR-13) dalam format 3 kartu Pastel Bento:
 * jumlah logbook bulan terpilih (Amber), total seluruh waktu (Sky),
 * dan hari wajib yang belum diisi sampai hari ini (Lilac).
 * Bila `calendarOverview` aktif tersedia, perhitungan memakai Kalender Magang;
 * bila tidak, memakai fallback aturan lama Senin–Jumat.
 */
export function MonthStatsCard({
  month: controlledMonth,
  showCalendar = false,
  calendarOverview = null,
  onSelectCalendarDate,
  afterSummarySlot,
}: MonthStatsCardProps = {}) {
  const today = getTodayLocalDateString();
  const currentMonth = getCurrentLocalMonthString(today);
  const month = controlledMonth ?? currentMonth;
  const isCurrentMonth = month === currentMonth;

  const { data, isLoading, isError, refetch } = useLogStats(month);

  const activePeriod =
    calendarOverview?.hasActivePeriod &&
    calendarOverview.activePeriod &&
    calendarOverview.monthSummary
      ? calendarOverview.activePeriod
      : null;
  const monthSummary = activePeriod ? calendarOverview?.monthSummary ?? null : null;

  const dayStatusMap = useMemo(() => {
    const map = new Map<string, CalendarDayStatus>();
    if (!calendarOverview?.dayStatuses) return map;
    for (const item of calendarOverview.dayStatuses) {
      map.set(item.date, item);
    }
    return map;
  }, [calendarOverview?.dayStatuses]);

  const loggedDates = useMemo(() => data?.loggedDates ?? [], [data?.loggedDates]);
  const loggedSet = useMemo(() => new Set(loggedDates), [loggedDates]);
  const missingDays = useMemo(() => {
    if (monthSummary) return monthSummary.missingDates;
    return data ? getMissingWeekdays(month, loggedDates, today) : [];
  }, [monthSummary, data, month, loggedDates, today]);

  const streakDays = useMemo(() => {
    if (activePeriod && typeof calendarOverview?.streakDays === 'number') {
      return isCurrentMonth ? calendarOverview.streakDays : 0;
    }
    return data && isCurrentMonth ? calculateLogStreak(loggedDates, today) : 0;
  }, [activePeriod, calendarOverview?.streakDays, data, isCurrentMonth, loggedDates, today]);

  const calendarCells = useMemo(
    () => (showCalendar ? getMonthCalendarCells(month) : []),
    [showCalendar, month],
  );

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
        {data && isCurrentMonth && streakDays > 0 && (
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
              chip={isCurrentMonth ? 'Bulan Ini' : 'Bulan Terpilih'}
              value={data.totalThisMonth}
              label={isCurrentMonth ? 'Logbook bulan ini' : 'Logbook bulan terpilih'}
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
              chip={activePeriod ? 'Kalender Magang' : 'Pelacak Hari Kerja'}
              value={missingDays.length}
              label={
                activePeriod
                  ? 'Hari wajib tanpa logbook'
                  : 'Hari kerja (Sen–Jum) tanpa logbook'
              }
              hint={
                monthSummary
                  ? `${monthSummary.requiredDaysFilled}/${monthSummary.requiredDaysElapsed} hari wajib terisi (${monthSummary.completionRate}%)`
                  : missingDays.length > 0
                    ? 'Klik tanggal di bawah untuk isi susulan'
                    : 'Target hari kerja terpenuhi'
              }
            />
          </dl>

          {monthSummary &&
            (monthSummary.exemptDaysCount > 0 ||
              monthSummary.wfhDaysCount > 0 ||
              monthSummary.extraWorkdaysCount > 0) && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {monthSummary.exemptDaysCount > 0 && (
                  <Badge variant="neutral" className="tabular-nums">
                    {monthSummary.exemptDaysCount} hari tidak wajib (Libur/Cuti/Sakit/Izin)
                  </Badge>
                )}
                {monthSummary.wfhDaysCount > 0 && (
                  <Badge variant="periwinkle" className="tabular-nums">
                    {monthSummary.wfhDaysCount} hari WFH
                  </Badge>
                )}
                {monthSummary.extraWorkdaysCount > 0 && (
                  <Badge variant="warning" className="tabular-nums">
                    {monthSummary.extraWorkdaysCount} hari kerja tambahan
                  </Badge>
                )}
              </div>
            )}

          {afterSummarySlot}

          {showCalendar && (
            <Card variant="white" radius="bento" className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-primary">
                  Kalender Kehadiran {formatMonthIndonesian(month)}
                </h3>
                <div
                  aria-hidden="true"
                  className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] font-medium text-muted"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-success-solid" />
                    <span>Terisi</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full border border-dashed border-warning-solid bg-warning-bg" />
                    <span>Belum diisi</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full border-2 border-calendar-today-border bg-calendar-today-bg" />
                    <span>Hari ini</span>
                  </span>
                </div>
              </div>

              <div
                aria-hidden="true"
                className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-muted"
              >
                {CALENDAR_WEEKDAYS.map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>

              <ul
                aria-label={`Kalender kehadiran ${formatMonthIndonesian(month)}`}
                className="mt-2 grid grid-cols-7 gap-1.5"
              >
                {calendarCells.map((dateStr, idx) => {
                  if (!dateStr) {
                    return <li key={`empty-${idx}`} aria-hidden="true" />;
                  }

                  const parsed = parseLocalDate(dateStr);
                  const dow = parsed.getDay();
                  const isToday = dateStr === today;
                  const isFuture = dateStr > today;
                  const isLogged = loggedSet.has(dateStr);
                  const dayNum = parsed.getDate();
                  const fullDate = formatDateIndonesian(dateStr);

                  const dayEval = activePeriod
                    ? evaluateCalendarDay(dateStr, activePeriod, dayStatusMap)
                    : null;
                  const specialStatus = dayEval?.status ?? null;
                  const specialMeta = specialStatus
                    ? CALENDAR_STATUS_VISUAL_META[specialStatus]
                    : null;
                  const isOutOfPeriod = Boolean(dayEval && !dayEval.inPeriod);
                  const isRequiredDay = dayEval
                    ? dayEval.isRequired
                    : dow >= 1 && dow <= 5;
                  const isMissing = !isLogged && !isFuture && isRequiredDay;

                  const cellClasses = cn(
                    'flex min-h-[48px] w-full flex-col items-center justify-center gap-0.5 rounded-ds-sm border px-0.5 py-1 text-xs font-semibold tabular-nums transition',
                    'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-card',
                    isToday
                      ? 'border-2 border-calendar-today-border bg-calendar-today-bg text-calendar-today-ink ring-2 ring-accent/20'
                      : specialMeta
                        ? cn(specialMeta.cellClassName, 'hover:opacity-90')
                        : isOutOfPeriod
                          ? 'border-border-subtle/50 bg-surface-subtle/30 text-disabled-ink'
                          : isLogged
                            ? 'border-success-border bg-success-bg text-success-ink hover:border-success-solid'
                            : isMissing
                              ? 'border-dashed border-warning-border bg-warning-bg text-warning-ink hover:border-solid hover:border-warning-solid'
                              : isFuture
                                ? 'cursor-not-allowed border-border-subtle/70 bg-surface-subtle/40 text-disabled-ink'
                                : 'border-border-subtle bg-surface-subtle/60 text-secondary',
                  );

                  const marker = (
                    <span className="flex items-center gap-1">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          isLogged
                            ? 'bg-success-solid'
                            : specialMeta
                              ? specialMeta.dotClassName
                              : isMissing
                                ? 'border border-warning-solid bg-transparent'
                                : isToday
                                  ? 'border border-calendar-today-border bg-transparent'
                                  : 'bg-transparent',
                        )}
                      />
                      {specialMeta && (
                        <span className="text-[9px] font-bold leading-none">
                          {specialMeta.shortLabel}
                        </span>
                      )}
                    </span>
                  );

                  // Saat periode aktif & handler manajemen status tersedia, klik tanggal dalam periode membuka dialog status/aksi
                  if (activePeriod && onSelectCalendarDate && dayEval?.inPeriod) {
                    const statusLabel = specialMeta
                      ? ` — ${specialMeta.label}${dayEval.note ? ` (${dayEval.note})` : ''}`
                      : isLogged
                        ? ' — Terisi'
                        : isMissing
                          ? ' — Wajib belum diisi'
                          : isFuture
                            ? ' — Mendatang'
                            : ' — Tidak wajib';

                    return (
                      <li key={dateStr}>
                        <button
                          type="button"
                          onClick={() => onSelectCalendarDate(dateStr)}
                          aria-current={isToday ? 'date' : undefined}
                          aria-label={`${fullDate}${statusLabel}. Klik untuk atur status kalender`}
                          className={cn(cellClasses, 'cursor-pointer')}
                        >
                          <span>{dayNum}</span>
                          {marker}
                        </button>
                      </li>
                    );
                  }

                  if (isFuture || isOutOfPeriod) {
                    return (
                      <li key={dateStr}>
                        <span
                          aria-disabled="true"
                          aria-label={
                            isOutOfPeriod
                              ? `${fullDate} (di luar periode magang)`
                              : `${fullDate} (tanggal mendatang)`
                          }
                          className={cellClasses}
                        >
                          <span>{dayNum}</span>
                          {marker}
                        </span>
                      </li>
                    );
                  }

                  if (isLogged) {
                    return (
                      <li key={dateStr}>
                        <Link
                          to={`/logs?from=${dateStr}&to=${dateStr}&page=1`}
                          aria-current={isToday ? 'date' : undefined}
                          aria-label={`Lihat logbook ${fullDate}`}
                          className={cellClasses}
                        >
                          <span>{dayNum}</span>
                          {marker}
                        </Link>
                      </li>
                    );
                  }

                  return (
                    <li key={dateStr}>
                      <Link
                        to={`/logs/new?date=${dateStr}`}
                        aria-current={isToday ? 'date' : undefined}
                        aria-label={`Isi logbook untuk ${fullDate}`}
                        className={cellClasses}
                      >
                        <span>{dayNum}</span>
                        {marker}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {activePeriod && onSelectCalendarDate && (
                <p className="mt-3 text-[11px] leading-relaxed text-muted">
                  Klik tanggal di dalam periode aktif ({activePeriod.name}) untuk menandai
                  Libur, Cuti, Sakit, Izin, WFH, atau Hari Kerja Tambahan.
                </p>
              )}
            </Card>
          )}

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
                {activePeriod
                  ? 'Semua hari wajib pada bulan ini sudah tercatat sampai hari ini.'
                  : 'Semua hari kerja bulan ini sudah tercatat sampai hari ini.'}
              </span>
            </div>
          )}
        </>
      )}
    </section>
  );
}
