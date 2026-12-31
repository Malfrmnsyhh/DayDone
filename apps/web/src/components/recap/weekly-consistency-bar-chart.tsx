import type { RecapWeeklyConsistencyBucket } from '@daydone/shared';
import { cn } from '../../lib/cn.js';
import {
  formatDateIndonesian,
  formatMonthYearIndonesian,
  parseLocalDate,
} from '../../lib/date.js';
import { Card } from '../ui/card.js';

export interface WeeklyConsistencyBarChartProps {
  month: string;
  buckets: readonly RecapWeeklyConsistencyBucket[];
}

function formatWeekSliceRange(startDate: string, endDate: string): string {
  const startDay = parseLocalDate(startDate).getDate();
  const endDay = parseLocalDate(endDate).getDate();
  const shortMonth = formatDateIndonesian(endDate, { month: 'short' });
  if (startDay === endDay) {
    return `${startDay} ${shortMonth}`;
  }
  return `${startDay}–${endDay} ${shortMonth}`;
}

/**
 * Bar chart konsistensi mingguan (Senin–Minggu yang beririsan dengan bulan terpilih).
 * Skala 0–100% jujur tanpa pemotongan sumbu, serta detail teks selalu terlihat tanpa hover.
 */
export function WeeklyConsistencyBarChart({
  month,
  buckets,
}: WeeklyConsistencyBarChartProps) {
  const monthLabel = formatMonthYearIndonesian(month);
  const activeBuckets = buckets.filter((b) => b.state === 'ACTIVE');
  const summaryText =
    activeBuckets.length > 0
      ? `Konsistensi mingguan ${monthLabel}: ${activeBuckets
          .map(
            (b) =>
              `${b.label} ${b.filledDays} dari ${b.requiredDaysElapsed} hari wajib terisi`,
          )
          .join('; ')}.`
      : `Belum ada minggu dengan hari wajib berjalan pada ${monthLabel}.`;

  return (
    <Card
      variant="white"
      radius="bento"
      className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6"
      data-testid="weekly-consistency-card"
    >
      <div>
        <h3 className="font-display text-sm font-bold text-primary">
          Konsistensi per Minggu
        </h3>
        <p className="mt-1 text-xs text-muted">
          Minggu kalender Senin–Minggu dalam {monthLabel} berdasarkan hari wajib
          yang sudah berjalan (skala 0–100%).
        </p>
      </div>

      <p className="sr-only">{summaryText}</p>

      <ul
        aria-label={`Konsistensi mingguan ${monthLabel}`}
        className="space-y-3"
      >
        {buckets.map((bucket) => {
          const rangeText = formatWeekSliceRange(
            bucket.startDate,
            bucket.endDate,
          );
          const isActive =
            bucket.state === 'ACTIVE' && bucket.percentage !== null;
          const isFull = isActive && bucket.percentage === 100;

          return (
            <li key={bucket.weekNumber} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs">
                <span className="font-semibold text-primary">
                  {bucket.label}{' '}
                  <span className="font-normal text-muted tabular-nums">
                    ({rangeText})
                  </span>
                </span>

                {isActive ? (
                  <span className="font-semibold text-secondary tabular-nums">
                    {bucket.filledDays} dari {bucket.requiredDaysElapsed} hari
                    wajib terisi ({bucket.percentage}%)
                  </span>
                ) : bucket.state === 'UPCOMING' ? (
                  <span className="text-[11px] font-medium text-muted">
                    Mendatang · belum berjalan
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-muted">
                    Tidak ada hari wajib berjalan
                  </span>
                )}
              </div>

              {isActive ? (
                <div
                  aria-hidden="true"
                  className="h-2.5 w-full overflow-hidden rounded-pill bg-surface-subtle"
                >
                  <div
                    style={{ width: `${bucket.percentage}%` }}
                    className={cn(
                      'h-full rounded-pill motion-safe:transition-[width] motion-safe:duration-500',
                      isFull ? 'bg-success-solid' : 'bg-accent',
                    )}
                  />
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="h-2.5 w-full rounded-pill border border-dashed border-border-default bg-surface-subtle/50"
                />
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
