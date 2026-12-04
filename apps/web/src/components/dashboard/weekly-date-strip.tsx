import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn.js';
import {
  formatDateIndonesian,
  getCurrentWeekDates,
  getTodayLocalDateString,
  parseLocalDate,
} from '../../lib/date.js';
import { Card } from '../ui/card.js';

interface WeeklyDateStripProps {
  loggedDates: readonly string[];
  today?: string;
  isLoading?: boolean;
  onSelectLoggedDate?: (date: string) => void;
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
}: WeeklyDateStripProps) {
  const weekDates = useMemo(() => getCurrentWeekDates(today), [today]);
  const loggedSet = useMemo(() => new Set(loggedDates), [loggedDates]);

  const missingWeekdaysInWeek = useMemo(() => {
    return weekDates.filter((dateStr) => {
      if (dateStr >= today) return false;
      const dow = parseLocalDate(dateStr).getDay();
      const isWeekday = dow >= 1 && dow <= 5;
      return isWeekday && !loggedSet.has(dateStr);
    });
  }, [weekDates, today, loggedSet]);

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
            const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
            const isLogged = loggedSet.has(dateStr);
            const isMissingPastWeekday = !isLogged && !isFuture && !isToday && isWeekday;
            const fullDateLabel = formatDateIndonesian(dateStr);

            const pillContent = (
              <>
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    isLogged
                      ? isToday
                        ? 'bg-bento-periwinkle'
                        : 'bg-dock'
                      : isMissingPastWeekday
                        ? 'bg-warning-solid'
                        : 'bg-transparent',
                  )}
                />
                <span
                  className={cn(
                    'text-[11px] font-medium leading-none',
                    isToday
                      ? 'text-inverse/80'
                      : isMissingPastWeekday
                        ? 'text-warning-ink'
                        : 'text-muted',
                  )}
                >
                  {dayLabel}
                </span>
                <span
                  className={cn(
                    'text-sm font-bold leading-none tabular-nums',
                    isToday
                      ? 'text-inverse'
                      : isMissingPastWeekday
                        ? 'text-warning-ink'
                        : 'text-primary',
                  )}
                >
                  {dayNumber}
                </span>
              </>
            );

            const baseClasses = cn(
              'flex min-h-[64px] w-full flex-col items-center justify-center gap-1.5 rounded-pill border px-1 py-2 text-center transition',
              'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card',
              isLoading && 'opacity-70',
              isToday
                ? 'border-dock bg-dock text-inverse shadow-xs'
                : isLogged
                  ? 'border-border-default bg-card text-primary hover:border-accent hover:bg-surface-subtle'
                  : isMissingPastWeekday
                    ? 'border-warning-solid/40 bg-warning-bg text-warning-ink hover:border-warning-solid'
                    : isFuture
                      ? 'cursor-not-allowed border-border-subtle bg-surface-subtle/50 text-muted opacity-55'
                      : 'border-border-subtle bg-surface-subtle/70 text-muted hover:border-border-default hover:text-primary',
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
                    aria-label={`Tampilkan logbook ${fullDateLabel}`}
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
      </div>

      {/* Catatan Ringkas Minggu Ini */}
      <p className="mt-4 text-xs leading-relaxed text-muted">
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
            belum diisi — klik tanggal kuning untuk isi susulan.
          </>
        ) : (
          <span>
            Titik gelap menandakan logbook sudah tercatat; klik tanggal untuk melihat atau
            mengisi catatan.
          </span>
        )}
      </p>
    </Card>
  );
}
