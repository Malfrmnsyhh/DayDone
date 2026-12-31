import {
  evaluateCalendarDay,
  type CalendarDayStatus,
  type CalendarOverview,
} from '@daydone/shared';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn.js';
import {
  formatDateIndonesian,
  getCurrentWeekDates,
  getTodayLocalDateString,
  parseLocalDate,
} from '../../lib/date.js';
import { CALENDAR_STATUS_VISUAL_META } from '../calendar/calendar-status-meta.js';
import { Card } from '../ui/card.js';

interface WeeklyDateStripProps {
  loggedDates: readonly string[];
  today?: string;
  isLoading?: boolean;
  onSelectLoggedDate?: (date: string) => void;
  /** Konteks Kalender Magang opsional; bila null memakai aturan bawaan Senin–Jumat. */
  calendarOverview?: CalendarOverview | null;
  /** Daftar status khusus minggu ini (termasuk lintas bulan) bila tersedia. */
  weekDayStatuses?: readonly CalendarDayStatus[];
}

const SHORT_WEEKDAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;

function formatWeekRangeLabel(weekDates: readonly string[]): string {
  const first = weekDates[0];
  const last = weekDates[weekDates.length - 1];
  if (!first || !last) return '';

  const firstDate = parseLocalDate(first);
  const lastDate = parseLocalDate(last);
  const sameMonth =
    firstDate.getMonth() === lastDate.getMonth() &&
    firstDate.getFullYear() === lastDate.getFullYear();

  if (sameMonth) {
    const monthYear = formatDateIndonesian(last, {
      month: 'short',
      year: 'numeric',
    });
    return `${firstDate.getDate()}–${lastDate.getDate()} ${monthYear}`;
  }

  return `${formatDateIndonesian(first, { day: 'numeric', month: 'short' })} – ${formatDateIndonesian(last, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

export function WeeklyDateStrip({
  loggedDates,
  today = getTodayLocalDateString(),
  isLoading = false,
  onSelectLoggedDate,
  calendarOverview = null,
  weekDayStatuses,
}: WeeklyDateStripProps) {
  const weekDates = useMemo(() => getCurrentWeekDates(today), [today]);
  const loggedSet = useMemo(() => new Set(loggedDates), [loggedDates]);

  const activePeriod =
    calendarOverview?.hasActivePeriod && calendarOverview.activePeriod
      ? calendarOverview.activePeriod
      : null;

  const statusMap = useMemo(() => {
    const map = new Map<string, CalendarDayStatus>();
    const source = weekDayStatuses ?? calendarOverview?.dayStatuses ?? [];
    for (const item of source) {
      map.set(item.date, item);
    }
    return map;
  }, [weekDayStatuses, calendarOverview?.dayStatuses]);

  const missingWeekdaysInWeek = useMemo(() => {
    return weekDates.filter((dateStr) => {
      if (dateStr >= today) return false;
      if (activePeriod) {
        const evalResult = evaluateCalendarDay(dateStr, activePeriod, statusMap);
        return evalResult.isRequired && !loggedSet.has(dateStr);
      }
      const dow = parseLocalDate(dateStr).getDay();
      const isWeekday = dow >= 1 && dow <= 5;
      return isWeekday && !loggedSet.has(dateStr);
    });
  }, [weekDates, today, loggedSet, activePeriod, statusMap]);

  const rangeLabel = useMemo(() => formatWeekRangeLabel(weekDates), [weekDates]);

  return (
    <Card
      variant="white"
      radius="bento"
      className="flex h-full flex-col justify-between p-5 sm:p-6"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-primary">
            Aktivitas Minggu Ini
          </h2>
          <span className="text-xs font-medium text-muted tabular-nums">
            {rangeLabel}
          </span>
        </div>

        <ul
          aria-label="Kalender aktivitas minggu ini"
          className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2"
        >
          {weekDates.map((dateStr) => {
            const parsed = parseLocalDate(dateStr);
            const dayOfWeek = parsed.getDay();
            const dayLabel = SHORT_WEEKDAY_LABELS[dayOfWeek];
            const dayNumber = parsed.getDate();
            const isToday = dateStr === today;
            const isFuture = dateStr > today;
            const dayEval = activePeriod
              ? evaluateCalendarDay(dateStr, activePeriod, statusMap)
              : null;
            const specialMeta = dayEval?.status
              ? CALENDAR_STATUS_VISUAL_META[dayEval.status]
              : null;
            const isRequiredDay = dayEval
              ? dayEval.isRequired
              : dayOfWeek >= 1 && dayOfWeek <= 5;
            const isLogged = loggedSet.has(dateStr);
            const isMissingPastWeekday = !isLogged && !isFuture && !isToday && isRequiredDay;
            const fullDateLabel = formatDateIndonesian(dateStr);

            const pillContent = (
              <>
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-2 w-2 rounded-full',
                    isLogged
                      ? 'bg-success-solid'
                      : specialMeta
                        ? specialMeta.dotClassName
                        : isToday
                          ? 'border-2 border-calendar-today-border bg-transparent'
                          : isMissingPastWeekday
                            ? 'border-[1.5px] border-warning-solid bg-transparent'
                            : 'bg-transparent',
                  )}
                />
                <span
                  className={cn(
                    'text-[11px] font-medium leading-none',
                    isToday
                      ? 'font-semibold text-calendar-today-ink'
                      : isMissingPastWeekday
                        ? 'text-warning-ink'
                        : isFuture
                          ? 'text-disabled-ink'
                          : 'text-muted',
                  )}
                >
                  {dayLabel}
                </span>
                <span
                  className={cn(
                    'text-sm font-bold leading-none tabular-nums',
                    isToday
                      ? 'text-calendar-today-ink'
                      : isMissingPastWeekday
                        ? 'text-warning-ink'
                        : isFuture
                          ? 'text-disabled-ink'
                          : 'text-primary',
                  )}
                >
                  {dayNumber}
                </span>
                {specialMeta && (
                  <span className="text-[9px] font-bold leading-none opacity-90">
                    {specialMeta.shortLabel}
                  </span>
                )}
              </>
            );

            const baseClasses = cn(
              'flex min-h-[68px] w-full flex-col items-center justify-center gap-1 rounded-pill border px-1 py-2 text-center transition',
              'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card',
              isLoading && 'opacity-70',
              isToday
                ? 'border-2 border-calendar-today-border bg-calendar-today-bg text-calendar-today-ink ring-2 ring-accent/25 shadow-xs'
                : specialMeta
                  ? specialMeta.cellClassName
                  : isLogged
                    ? 'border-border-default bg-card text-primary hover:border-accent hover:bg-surface-subtle'
                    : isMissingPastWeekday
                      ? 'border-dashed border-warning-border bg-warning-bg text-warning-ink hover:border-warning-solid'
                      : isFuture
                        ? 'cursor-not-allowed border-border-subtle/80 bg-surface-subtle/50 text-disabled-ink'
                        : 'border-border-subtle bg-surface-subtle/70 text-secondary hover:border-border-default hover:text-primary',
            );

            if (isFuture) {
              return (
                <li key={dateStr}>
                  <span
                    aria-disabled="true"
                    aria-label={`${fullDateLabel} (tanggal mendatang)`}
                    className={baseClasses}
                  >
                    {pillContent}
                  </span>
                </li>
              );
            }

            if (isLogged && onSelectLoggedDate) {
              return (
                <li key={dateStr}>
                  <button
                    type="button"
                    onClick={() => onSelectLoggedDate(dateStr)}
                    aria-current={isToday ? 'date' : undefined}
                    aria-label={
                      isToday
                        ? `Tampilkan logbook hari ini, ${fullDateLabel}`
                        : `Tampilkan logbook ${fullDateLabel}`
                    }
                    className={cn(baseClasses, 'cursor-pointer')}
                  >
                    {pillContent}
                  </button>
                </li>
              );
            }

            return (
              <li key={dateStr}>
                <Link
                  to={`/logs/new?date=${dateStr}`}
                  aria-current={isToday ? 'date' : undefined}
                  aria-label={
                    isToday
                      ? `Catat logbook hari ini, ${fullDateLabel}`
                      : `Isi logbook susulan untuk ${fullDateLabel}`
                  }
                  className={baseClasses}
                >
                  {pillContent}
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Legenda bentuk & warna (aksesibilitas non-warna) */}
        <div
          aria-hidden="true"
          className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-muted"
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-success-solid" />
            <span>Terisi</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full border-[1.5px] border-warning-solid" />
            <span>Belum diisi</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-calendar-today-border bg-calendar-today-bg" />
            <span>Hari ini</span>
          </span>
        </div>
      </div>

      {/* Catatan Ringkas Minggu Ini */}
      <p className="mt-3 text-xs leading-relaxed text-muted">
        {missingWeekdaysInWeek.length > 0 ? (
          <>
            <span className="font-semibold text-warning-ink">
              {missingWeekdaysInWeek
                .map((d) =>
                  formatDateIndonesian(d, {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  }),
                )
                .join(', ')}
            </span>{' '}
            belum diisi — klik tanggal bertanda garis putus-putus untuk isi susulan.
          </>
        ) : (
          <span>
            Titik hijau menandakan logbook sudah tercatat; klik tanggal untuk melihat
            atau mengisi catatan.
          </span>
        )}
      </p>
    </Card>
  );
}
