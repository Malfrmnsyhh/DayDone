import { DEFAULT_SCHEDULE_TIMEZONE } from '@daydone/shared';
import {
  ArrowRight,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTodayScheduleEvents } from '../../api/schedule.js';
import { cn } from '../../lib/cn.js';
import {
  formatEventTimeRange,
  getDayQueryRange,
} from '../../lib/schedule-date.js';
import { pickTodayScheduleHighlights } from '../schedule/schedule-layout.js';
import {
  getScheduleEventToneClasses,
  SCHEDULE_STATUS_META,
} from '../schedule/schedule-style.js';
import { TagBadge } from '../tags/tag-badge.js';
import { Badge } from '../ui/badge.js';
import { Button, buttonVariants } from '../ui/button.js';
import { Card } from '../ui/card.js';

export interface TodayScheduleCardProps {
  today: string;
  enabled?: boolean;
  timeZone?: string;
}

export function TodayScheduleCard({
  today,
  enabled = true,
  timeZone = DEFAULT_SCHEDULE_TIMEZONE,
}: TodayScheduleCardProps) {
  const dayRange = useMemo(
    () => getDayQueryRange(today, timeZone),
    [today, timeZone],
  );

  const {
    data: events = [],
    isLoading,
    isError,
    refetch,
  } = useTodayScheduleEvents(
    { from: dayRange.from, to: dayRange.to },
    { enabled },
  );

  const { items, totalCount } = useMemo(
    () => pickTodayScheduleHighlights(events, new Date().toISOString(), 3),
    [events],
  );

  const scheduleHref = `/schedule?date=${today}`;

  return (
    <section aria-labelledby="home-today-schedule-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2
            id="home-today-schedule-heading"
            className="font-display text-base font-bold text-primary"
          >
            Jadwal Hari Ini
          </h2>
          {!isLoading && !isError && totalCount > 0 && (
            <Badge variant="periwinkle" className="px-2.5 py-0.5 text-[11px] tabular-nums">
              {totalCount} agenda
            </Badge>
          )}
        </div>

        <Link
          to={scheduleHref}
          className="inline-flex items-center gap-1 rounded-pill text-xs font-semibold text-accent transition hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span>Buka Jadwal</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat jadwal hari ini"
          className="animate-pulse rounded-bento border border-border-subtle bg-card p-5"
        >
          <span className="sr-only">Memuat jadwal hari ini...</span>
          <div aria-hidden="true" className="space-y-2.5">
            <div className="h-10 rounded-ds-sm bg-surface-subtle" />
            <div className="h-10 rounded-ds-sm bg-surface-subtle" />
          </div>
        </div>
      )}

      {isError && (
        <Card
          aria-live="polite"
          variant="danger"
          radius="bento"
          className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm"
        >
          <span className="font-medium text-danger-ink">
            Gagal memuat jadwal hari ini.
          </span>
          <Button variant="danger" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muat Ulang</span>
          </Button>
        </Card>
      )}

      {!isLoading && !isError && items.length === 0 && (
        <Card
          variant="white"
          radius="bento"
          className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ds-sm border border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink"
            >
              <CalendarClock className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-primary">
                Belum ada jadwal hari ini
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Susun agenda harian Anda agar kegiatan magang lebih terarah.
              </p>
            </div>
          </div>

          <Link
            to={scheduleHref}
            className={buttonVariants({
              variant: 'soft-periwinkle',
              size: 'sm',
              className: 'self-start sm:self-auto',
            })}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Buat Jadwal Pertama</span>
          </Link>
        </Card>
      )}

      {!isLoading && !isError && items.length > 0 && (
        <Card variant="white" radius="bento" className="p-4 sm:p-5">
          <ul className="space-y-2.5">
            {items.map(({ event, isOngoing, isNext }) => {
              const tone = getScheduleEventToneClasses(event);
              const statusMeta = SCHEDULE_STATUS_META[event.status];
              const timeLabel = formatEventTimeRange(event, timeZone);

              return (
                <li key={event.id}>
                  <Link
                    to={scheduleHref}
                    aria-label={`${event.title}, ${timeLabel}, status ${statusMeta.label}`}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-2.5 rounded-ds-md border-l-4 px-3.5 py-2.5 transition hover:opacity-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                      tone.surfaceClassName,
                      tone.accentBarClassName,
                      tone.stateClassName,
                      (isOngoing || isNext) && 'ring-1 ring-accent/50',
                    )}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold opacity-90 tabular-nums">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{timeLabel}</span>
                        {isOngoing && (
                          <Badge
                            variant="warning"
                            className="px-2 py-0 text-[10px]"
                          >
                            Sedang berlangsung
                          </Badge>
                        )}
                        {isNext && (
                          <Badge
                            variant="periwinkle"
                            className="px-2 py-0 text-[10px]"
                          >
                            Berikutnya
                          </Badge>
                        )}
                      </div>

                      <p
                        className={cn(
                          'flex items-center gap-1.5 font-display text-sm font-bold leading-snug',
                          event.status === 'CANCELLED' && 'line-through',
                        )}
                      >
                        {event.status === 'DONE' && (
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-success-solid"
                            aria-hidden="true"
                          />
                        )}
                        {event.status === 'CANCELLED' && (
                          <Ban
                            className="h-3.5 w-3.5 shrink-0 text-muted"
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate">{event.title}</span>
                      </p>

                      {event.tags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 pt-0.5">
                          {event.tags.slice(0, 2).map((tag) => (
                            <TagBadge key={tag.id} tag={tag} size="sm" />
                          ))}
                          {event.tags.length > 2 && (
                            <span className="text-[10px] font-semibold opacity-80">
                              +{event.tags.length - 2}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <Badge
                      variant={statusMeta.badgeVariant}
                      className="shrink-0 px-2.5 py-0.5 text-[11px]"
                    >
                      {statusMeta.label}
                    </Badge>
                  </Link>
                </li>
              );
            })}
          </ul>

          {totalCount > items.length && (
            <div className="mt-3 border-t border-border-subtle pt-2.5 text-right">
              <Link
                to={scheduleHref}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span>+{totalCount - items.length} jadwal lainnya hari ini</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </Card>
      )}
    </section>
  );
}
