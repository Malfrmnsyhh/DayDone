import type {
  RecapStatusCompositionData,
  RecapStatusCompositionKey,
} from '@daydone/shared';
import { CalendarDays, Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn.js';
import {
  formatMonthYearIndonesian,
  formatShortDateIndonesian,
} from '../../lib/date.js';
import { buttonVariants } from '../ui/button.js';
import { Card } from '../ui/card.js';

export interface StatusCompositionBarChartProps {
  month: string;
  data: RecapStatusCompositionData | null;
}

const SEGMENT_COLORS: Record<RecapStatusCompositionKey, string> = {
  ROUTINE_WORKDAY: 'bg-success-solid',
  WFH: 'bg-bento-sky-border',
  EXTRA_WORKDAY: 'bg-bento-amber-border',
  EXEMPT: 'bg-bento-lilac-border',
  ROUTINE_NON_WORKDAY: 'bg-border-default',
};

/**
 * Stacked bar komposisi 5 kategori hari saling eksklusif untuk irisan bulan terpilih
 * dan periode magang aktif. Bila tidak ada periode aktif, menampilkan catatan fallback
 * Senin–Jumat secara ringkas tanpa mengarang status khusus.
 */
export function StatusCompositionBarChart({
  month,
  data,
}: StatusCompositionBarChartProps) {
  const monthLabel = formatMonthYearIndonesian(month);

  if (!data) {
    return (
      <Card
        variant="white"
        radius="bento"
        className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6"
        data-testid="status-composition-card"
      >
        <div>
          <h3 className="font-display text-sm font-bold text-primary">
            Komposisi Status Hari
          </h3>
          <p className="mt-1 text-xs text-muted">
            Ringkasan hari kerja rutin, WFH, hari kerja tambahan, dan hari tidak
            wajib dari Kalender Magang.
          </p>
        </div>

        <div
          role="status"
          className="flex flex-1 flex-col items-center justify-center rounded-ds-md border border-dashed border-border-default bg-surface-subtle/50 p-5 text-center"
        >
          <CalendarDays className="h-7 w-7 text-muted" aria-hidden="true" />
          <p className="mt-2.5 text-sm font-semibold text-primary">
            Menggunakan jadwal bawaan Senin–Jumat
          </p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
            Aktifkan periode Kalender Magang di Pengaturan untuk melihat
            komposisi hari kerja rutin, WFH, hari kerja tambahan, dan hari libur
            atau izin.
          </p>
          <Link
            to="/settings"
            className={buttonVariants({
              variant: 'secondary',
              size: 'sm',
              className: 'mt-3.5',
            })}
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Atur Kalender Magang</span>
          </Link>
        </div>
      </Card>
    );
  }

  if (data.totalDaysInIntersection === 0) {
    return (
      <Card
        variant="white"
        radius="bento"
        className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6"
        data-testid="status-composition-card"
      >
        <div>
          <h3 className="font-display text-sm font-bold text-primary">
            Komposisi Status Hari
          </h3>
          <p className="mt-1 text-xs text-muted">
            Komposisi hari terjadwal pada irisan {monthLabel} dan periode{' '}
            {data.periodName}.
          </p>
        </div>

        <div
          role="status"
          className="flex flex-1 flex-col items-center justify-center rounded-ds-md border border-dashed border-border-default bg-surface-subtle/50 p-6 text-center"
        >
          <CalendarDays className="h-7 w-7 text-muted" aria-hidden="true" />
          <p className="mt-2.5 text-sm font-semibold text-primary">
            Bulan ini di luar periode aktif
          </p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
            Tidak ada tanggal pada {monthLabel} yang termasuk dalam rentang
            periode {data.periodName}.
          </p>
        </div>
      </Card>
    );
  }

  const summaryText = `Komposisi jadwal ${monthLabel} pada periode ${data.periodName} (${data.totalDaysInIntersection} hari terjadwal): ${data.segments
    .map((seg) => `${seg.label} ${seg.count} hari`)
    .join(', ')}.`;

  return (
    <Card
      variant="white"
      radius="bento"
      className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6"
      data-testid="status-composition-card"
    >
      <div>
        <h3 className="font-display text-sm font-bold text-primary">
          Komposisi Status Hari Terjadwal
        </h3>
        <p className="mt-1 text-xs text-muted">
          Seluruh {data.totalDaysInIntersection} hari terjadwal dalam irisan{' '}
          {monthLabel} &amp; periode {data.periodName} (termasuk rencana bulan
          ini).
        </p>
      </div>

      <p className="sr-only">{summaryText}</p>

      <div className="space-y-4">
        {/* Stacked Horizontal Bar */}
        <div
          role="img"
          aria-label={summaryText}
          className="flex h-4 w-full overflow-hidden rounded-pill bg-surface-subtle"
        >
          {data.segments
            .filter((segment) => segment.count > 0)
            .map((segment) => {
              const widthPercent =
                (segment.count / data.totalDaysInIntersection) * 100;
              return (
                <div
                  key={segment.key}
                  style={{ width: `${widthPercent}%` }}
                  title={`${segment.label}: ${segment.count} hari`}
                  className={cn(
                    'h-full motion-safe:transition-[width] motion-safe:duration-500 first:rounded-l-pill last:rounded-r-pill',
                    SEGMENT_COLORS[segment.key],
                  )}
                />
              );
            })}
        </div>

        {/* Always-visible Legend with raw counts */}
        <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
          {data.segments.map((segment) => (
            <div
              key={segment.key}
              className="flex items-center justify-between gap-2 rounded-ds-xs border border-border-subtle bg-surface-subtle/40 px-3 py-1.5"
            >
              <dt className="flex min-w-0 items-center gap-2 font-medium text-primary">
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-2.5 w-2.5 shrink-0 rounded-full',
                    SEGMENT_COLORS[segment.key],
                  )}
                />
                <span className="truncate">{segment.label}</span>
              </dt>
              <dd className="shrink-0 font-bold text-primary tabular-nums">
                {segment.count} hari
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {data.intersectionStart && data.intersectionEnd && (
        <p className="border-t border-border-subtle pt-3 text-[11px] font-medium text-muted tabular-nums">
          Irisan periode: {formatShortDateIndonesian(data.intersectionStart)} –{' '}
          {formatShortDateIndonesian(data.intersectionEnd)} · Total{' '}
          {data.totalDaysInIntersection} hari terjadwal
        </p>
      )}
    </Card>
  );
}
