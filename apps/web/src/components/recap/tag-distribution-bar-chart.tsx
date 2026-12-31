import type { RecapTagDistributionSummary } from '@daydone/shared';
import { Tags } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { formatMonthYearIndonesian } from '../../lib/date.js';
import { TAG_DOT_CLASSES } from '../tags/tag-badge.js';
import { Card } from '../ui/card.js';

export interface TagDistributionBarChartProps {
  month: string;
  totalThisMonth: number;
  summary: RecapTagDistributionSummary;
}

/**
 * Horizontal bar chart distribusi pemakaian tag pada bulan terpilih (maks. 6 teratas + Lainnya).
 * Menampilkan jumlah logbook asli (bukan persentase berjumlah 100% karena satu logbook dapat bertag ganda).
 */
export function TagDistributionBarChart({
  month,
  totalThisMonth,
  summary,
}: TagDistributionBarChartProps) {
  const monthLabel = formatMonthYearIndonesian(month);

  if (!summary.hasTaggedLogs) {
    return (
      <Card
        variant="white"
        radius="bento"
        className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6"
        data-testid="tag-distribution-card"
      >
        <div>
          <h3 className="font-display text-sm font-bold text-primary">
            Distribusi Tag &amp; Kegiatan
          </h3>
          <p className="mt-1 text-xs text-muted">
            Pemakaian tag pada logbook {monthLabel} (maks. 6 tag teratas).
          </p>
        </div>

        <div
          role="status"
          className="flex flex-1 flex-col items-center justify-center rounded-ds-md border border-dashed border-border-default bg-surface-subtle/50 p-6 text-center"
        >
          <Tags className="h-7 w-7 text-muted" aria-hidden="true" />
          <p className="mt-2.5 text-sm font-semibold text-primary">
            {totalThisMonth === 0
              ? `Belum ada logbook pada ${monthLabel}`
              : 'Belum ada logbook bertag'}
          </p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
            {totalThisMonth === 0
              ? 'Tambahkan logbook dan tag kegiatan agar distribusi aktivitas bulan ini terlihat di sini.'
              : `Seluruh ${summary.untaggedLogCount} logbook pada ${monthLabel} belum memiliki tag.`}
          </p>
        </div>
      </Card>
    );
  }

  const summaryText = `Distribusi pemakaian tag ${monthLabel}: ${summary.entries
    .map((e) => `${e.name} ${e.logCount} logbook`)
    .join(', ')}${
    summary.otherEntry
      ? `, Lainnya (${summary.otherEntry.tagCount} tag) ${summary.otherEntry.logCount} pemakaian`
      : ''
  }.${
    summary.untaggedLogCount > 0
      ? ` ${summary.untaggedLogCount} logbook tanpa tag.`
      : ''
  }`;

  return (
    <Card
      variant="white"
      radius="bento"
      className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6"
      data-testid="tag-distribution-card"
    >
      <div>
        <h3 className="font-display text-sm font-bold text-primary">
          Distribusi Tag &amp; Kegiatan
        </h3>
        <p className="mt-1 text-xs text-muted">
          Jumlah logbook yang memakai tiap tag pada {monthLabel}. Satu logbook
          dapat memiliki lebih dari satu tag.
        </p>
      </div>

      <p className="sr-only">{summaryText}</p>

      <ul
        aria-label={`Distribusi tag ${monthLabel}`}
        className="space-y-3"
      >
        {summary.entries.map((entry) => {
          const widthPercent =
            summary.maxCount > 0
              ? Math.max(4, Math.round((entry.logCount / summary.maxCount) * 100))
              : 0;
          const barColorClass =
            TAG_DOT_CLASSES[entry.color] ?? TAG_DOT_CLASSES.periwinkle;

          return (
            <li key={entry.tagId} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex min-w-0 items-center gap-2 font-semibold text-primary">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'h-2.5 w-2.5 shrink-0 rounded-full',
                      barColorClass,
                    )}
                  />
                  <span className="truncate">{entry.name}</span>
                </span>
                <span className="shrink-0 font-semibold text-secondary tabular-nums">
                  {entry.logCount} logbook
                </span>
              </div>

              <div
                aria-hidden="true"
                className="h-2.5 w-full overflow-hidden rounded-pill bg-surface-subtle"
              >
                <div
                  style={{ width: `${widthPercent}%` }}
                  className={cn(
                    'h-full rounded-pill motion-safe:transition-[width] motion-safe:duration-500',
                    barColorClass,
                  )}
                />
              </div>
            </li>
          );
        })}

        {summary.otherEntry && (
          <li className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex min-w-0 items-center gap-2 font-semibold text-secondary">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full bg-muted"
                />
                <span className="truncate">
                  {summary.otherEntry.label} ({summary.otherEntry.tagCount} tag)
                </span>
              </span>
              <span className="shrink-0 font-semibold text-secondary tabular-nums">
                {summary.otherEntry.logCount} pemakaian
              </span>
            </div>

            <div
              aria-hidden="true"
              className="h-2.5 w-full overflow-hidden rounded-pill bg-surface-subtle"
            >
              <div
                style={{
                  width: `${
                    summary.maxCount > 0
                      ? Math.max(
                          4,
                          Math.round(
                            (summary.otherEntry.logCount / summary.maxCount) *
                              100,
                          ),
                        )
                      : 0
                  }%`,
                }}
                className="h-full rounded-pill bg-muted motion-safe:transition-[width] motion-safe:duration-500"
              />
            </div>
          </li>
        )}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3 text-[11px] font-medium text-muted tabular-nums">
        <span>{summary.taggedLogCount} logbook bertag</span>
        {summary.untaggedLogCount > 0 && (
          <span>{summary.untaggedLogCount} logbook tanpa tag</span>
        )}
      </div>
    </Card>
  );
}
