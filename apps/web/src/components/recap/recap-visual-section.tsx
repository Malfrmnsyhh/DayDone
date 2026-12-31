import {
  computeRecapConsistencyDonut,
  computeRecapStatusComposition,
  computeRecapWeeklyConsistency,
  summarizeRecapTagDistribution,
  type CalendarOverview,
  type LogStats,
} from '@daydone/shared';
import { BarChart3, RefreshCw } from 'lucide-react';
import { useMemo } from 'react';
import { formatMonthYearIndonesian } from '../../lib/date.js';
import { Button } from '../ui/button.js';
import { Card } from '../ui/card.js';
import { ConsistencyDonutChart } from './consistency-donut-chart.js';
import { StatusCompositionBarChart } from './status-composition-bar-chart.js';
import { TagDistributionBarChart } from './tag-distribution-bar-chart.js';
import { WeeklyConsistencyBarChart } from './weekly-consistency-bar-chart.js';

export interface RecapVisualSectionProps {
  month: string;
  today: string;
  stats?: LogStats;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  calendarOverview: CalendarOverview | null;
}

/**
 * Section Visual Produktivitas pada halaman Rekap:
 * 1) Donut konsistensi hari wajib, 2) Bar konsistensi mingguan (Sen–Min),
 * 3) Horizontal bar distribusi tag, 4) Stacked bar komposisi status hari terjadwal.
 */
export function RecapVisualSection({
  month,
  today,
  stats,
  isLoading,
  isError,
  onRetry,
  calendarOverview,
}: RecapVisualSectionProps) {
  const monthLabel = formatMonthYearIndonesian(month);
  const loggedDates = useMemo(() => stats?.loggedDates ?? [], [stats?.loggedDates]);

  const donutData = useMemo(
    () =>
      stats
        ? computeRecapConsistencyDonut(month, today, loggedDates, calendarOverview)
        : null,
    [stats, month, today, loggedDates, calendarOverview],
  );

  const weeklyBuckets = useMemo(
    () =>
      stats
        ? computeRecapWeeklyConsistency(month, today, loggedDates, calendarOverview)
        : [],
    [stats, month, today, loggedDates, calendarOverview],
  );

  const tagSummary = useMemo(
    () =>
      stats
        ? summarizeRecapTagDistribution(
            stats.tagDistribution,
            stats.taggedLogCount ?? 0,
            stats.untaggedLogCount ?? Math.max(0, stats.totalThisMonth - (stats.taggedLogCount ?? 0)),
          )
        : null,
    [stats],
  );

  const statusComposition = useMemo(
    () => computeRecapStatusComposition(month, calendarOverview),
    [month, calendarOverview],
  );

  return (
    <section
      aria-labelledby="recap-visual-productivity-heading"
      data-testid="recap-visual-productivity-section"
      className="space-y-4"
    >
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
          <BarChart3 className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Visual Produktivitas</span>
        </div>
        <h2
          id="recap-visual-productivity-heading"
          className="mt-1 font-display text-base font-bold text-primary"
        >
          Pola Konsistensi &amp; Distribusi Kegiatan {monthLabel}
        </h2>
        <p className="mt-0.5 text-xs text-muted">
          Mengukur konsistensi pencatatan hari wajib dan sebaran tag kegiatan
          pada bulan terpilih.
        </p>
      </div>

      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat Visual Produktivitas"
          className="grid animate-pulse grid-cols-1 gap-4 lg:grid-cols-2"
        >
          <span className="sr-only">Memuat Visual Produktivitas...</span>
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              aria-hidden="true"
              className="h-56 rounded-bento border border-border-subtle bg-surface-subtle"
            />
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <Card
          role="alert"
          variant="danger"
          radius="bento"
          className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm"
        >
          <span className="font-medium text-danger-ink">
            Gagal memuat data Visual Produktivitas untuk {monthLabel}.
          </span>
          <Button variant="danger" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat Ulang Visual</span>
          </Button>
        </Card>
      )}

      {!isLoading && !isError && donutData && tagSummary && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="min-w-0">
            <ConsistencyDonutChart data={donutData} />
          </div>
          <div className="min-w-0">
            <WeeklyConsistencyBarChart month={month} buckets={weeklyBuckets} />
          </div>
          <div className="min-w-0">
            <TagDistributionBarChart
              month={month}
              totalThisMonth={stats?.totalThisMonth ?? 0}
              summary={tagSummary}
            />
          </div>
          <div className="min-w-0">
            <StatusCompositionBarChart month={month} data={statusComposition} />
          </div>
        </div>
      )}
    </section>
  );
}
