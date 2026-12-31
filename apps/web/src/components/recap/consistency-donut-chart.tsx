import type { RecapConsistencyDonutData } from '@daydone/shared';
import { CalendarCheck2 } from 'lucide-react';
import { formatMonthYearIndonesian } from '../../lib/date.js';
import { Badge } from '../ui/badge.js';
import { Card } from '../ui/card.js';

export interface ConsistencyDonutChartProps {
  data: RecapConsistencyDonutData;
}

const RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Donut chart SVG ringan untuk konsistensi pencatatan hari wajib berjalan.
 * Menggunakan token DayDone (Light/Dark/System) dan menghormati `prefers-reduced-motion`.
 */
export function ConsistencyDonutChart({ data }: ConsistencyDonutChartProps) {
  const monthLabel = formatMonthYearIndonesian(data.month);
  const modeLabel =
    data.mode === 'CALENDAR' ? 'Kalender Magang' : 'Jadwal bawaan Senin–Jumat';

  if (!data.hasElapsedRequiredDays || data.percentage === null) {
    return (
      <Card
        variant="white"
        radius="bento"
        className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6"
        data-testid="consistency-donut-card"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-primary">
              Konsistensi Hari Wajib
            </h3>
            <Badge variant="neutral" className="text-[11px]">
              {modeLabel}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted">
            Proporsi hari wajib berjalan yang sudah memiliki logbook pada {monthLabel}.
          </p>
        </div>

        <div
          role="status"
          className="flex flex-1 flex-col items-center justify-center rounded-ds-md border border-dashed border-border-default bg-surface-subtle/50 p-6 text-center"
        >
          <CalendarCheck2
            className="h-7 w-7 text-muted"
            aria-hidden="true"
          />
          <p className="mt-2.5 text-sm font-semibold text-primary">
            Belum ada hari wajib berjalan
          </p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
            Hari wajib pada {monthLabel} belum berjalan atau seluruh tanggal yang
            berlalu berada di luar periode / berstatus tidak wajib.
          </p>
        </div>
      </Card>
    );
  }

  const filledRatio =
    data.requiredDaysElapsed > 0
      ? data.filledDays / data.requiredDaysElapsed
      : 0;
  const filledDashOffset = CIRCUMFERENCE * (1 - filledRatio);
  const chartSummary = `Konsistensi ${monthLabel}: ${data.percentage}%, terisi ${data.filledDays} hari dan belum terisi ${data.missingDays} hari dari ${data.requiredDaysElapsed} hari wajib berjalan.`;

  return (
    <Card
      variant="white"
      radius="bento"
      className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6"
      data-testid="consistency-donut-card"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-primary">
            Konsistensi Hari Wajib
          </h3>
          <Badge variant="neutral" className="text-[11px]">
            {modeLabel}
          </Badge>
        </div>
        <p className="mt-1 text-xs text-muted">
          Hari wajib yang sudah berjalan pada {monthLabel} (terisi vs belum terisi).
        </p>
      </div>

      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
        <div
          role="img"
          aria-label={chartSummary}
          className="relative flex h-36 w-36 shrink-0 items-center justify-center"
        >
          <svg
            viewBox="0 0 120 120"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
            focusable="false"
          >
            {/* Track: sisa/belum terisi */}
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              stroke={
                data.missingDays > 0
                  ? 'var(--color-warning-solid)'
                  : 'var(--color-surface-subtle)'
              }
              strokeOpacity={data.missingDays > 0 ? 0.35 : 1}
              strokeWidth="14"
            />
            {/* Segmen terisi */}
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              stroke="var(--color-success-solid)"
              strokeWidth="14"
              strokeLinecap={data.filledDays > 0 ? 'round' : 'butt'}
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={filledDashOffset}
              className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-500"
            />
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              data-testid="consistency-donut-percentage"
              className="font-display text-2xl font-bold leading-none text-primary tabular-nums"
            >
              {data.percentage}%
            </span>
            <span className="mt-1 text-[11px] font-medium text-muted">
              terisi
            </span>
          </div>
        </div>

        <div className="w-full min-w-0 flex-1 space-y-2.5">
          <p className="sr-only">{chartSummary}</p>

          <dl className="space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2 rounded-ds-sm border border-success-border bg-success-bg px-3 py-2 text-success-ink">
              <dt className="flex items-center gap-2 font-semibold">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full bg-success-solid"
                />
                <span>Terisi</span>
              </dt>
              <dd className="font-bold tabular-nums">
                Terisi {data.filledDays} hari
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-ds-sm border border-warning-border bg-warning-bg px-3 py-2 text-warning-ink">
              <dt className="flex items-center gap-2 font-semibold">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-warning-solid bg-warning-solid/40"
                />
                <span>Belum terisi</span>
              </dt>
              <dd className="font-bold tabular-nums">
                Belum terisi {data.missingDays} hari
              </dd>
            </div>
          </dl>

          <p className="text-[11px] font-medium text-muted tabular-nums">
            Total penyebut: {data.requiredDaysElapsed} hari wajib berjalan.
            {data.optionalLoggedDays > 0 && (
              <>
                {' '}
                ({data.optionalLoggedDays} logbook di hari tidak wajib tetap
                tersimpan dan tidak mengubah konsistensi.)
              </>
            )}
          </p>
        </div>
      </div>
    </Card>
  );
}
