import type { ScheduleEvent } from '@daydone/shared';
import {
  Ban,
  CalendarPlus,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
} from 'lucide-react';
import {
  formatDateLongId,
  formatEventTimeRange,
} from '../../lib/schedule-date.js';
import { cn } from '../../lib/cn.js';
import { TagBadge } from '../tags/tag-badge.js';
import { Badge } from '../ui/badge.js';
import { Button } from '../ui/button.js';
import { Card } from '../ui/card.js';
import type { ScheduleDayCalendarContext } from './schedule-calendar-context.js';
import type { ScheduleDaySegment } from './schedule-layout.js';
import {
  getScheduleEventToneClasses,
  SCHEDULE_STATUS_META,
} from './schedule-style.js';

export interface ScheduleAgendaViewProps {
  dates: readonly string[];
  segmentsByDate: Map<string, ScheduleDaySegment[]>;
  today: string;
  selectedDate: string;
  timeZone: string;
  rangeLabel: string;
  getDayContext: (date: string) => ScheduleDayCalendarContext | null;
  hasActiveFilters: boolean;
  onSelectEvent: (event: ScheduleEvent) => void;
  onAddAtDate: (date: string) => void;
  onClearFilters?: () => void;
}

export function ScheduleAgendaView({
  dates,
  segmentsByDate,
  today,
  selectedDate,
  timeZone,
  rangeLabel,
  getDayContext,
  hasActiveFilters,
  onSelectEvent,
  onAddAtDate,
  onClearFilters,
}: ScheduleAgendaViewProps) {
  const populatedDates = dates.filter(
    (date) => (segmentsByDate.get(date)?.length ?? 0) > 0,
  );

  if (populatedDates.length === 0) {
    return (
      <Card
        variant="white"
        radius="bento"
        className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center"
      >
        <div
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-ds-md border border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink"
        >
          <CalendarPlus className="h-6 w-6" />
        </div>
        <div className="max-w-sm space-y-1">
          <h2 className="font-display text-base font-bold text-primary">
            {hasActiveFilters
              ? 'Tidak ada jadwal yang cocok dengan filter'
              : 'Belum ada jadwal pada rentang ini'}
          </h2>
          <p className="text-xs leading-relaxed text-muted">
            {hasActiveFilters
              ? `Tidak ditemukan agenda untuk filter aktif pada rentang ${rangeLabel}.`
              : `Agenda untuk 14 hari (${rangeLabel}) masih kosong. Mulai rencanakan kegiatan magang Anda.`}
          </p>
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          {hasActiveFilters && onClearFilters && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClearFilters}
            >
              Bersihkan Filter
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => onAddAtDate(selectedDate)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Jadwal</span>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4" data-testid="schedule-agenda-view">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-xs font-medium text-muted">
          Menampilkan tanggal yang memiliki jadwal dalam rentang 14 hari ({rangeLabel}).
        </p>
      </div>

      {populatedDates.map((date) => {
        const segments = segmentsByDate.get(date) ?? [];
        const dayCtx = getDayContext(date);
        const isToday = date === today;
        const isSelected = date === selectedDate;

        return (
          <Card
            key={date}
            variant="white"
            radius="bento"
            className={cn(
              'overflow-hidden p-4 sm:p-5',
              isSelected && 'border-selected-border',
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <h2 className="font-display text-sm font-bold text-primary sm:text-base">
                  {formatDateLongId(date)}
                </h2>
                {isToday && (
                  <Badge variant="periwinkle" className="px-2.5 py-0.5 text-[11px]">
                    Hari ini
                  </Badge>
                )}
                {dayCtx && (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-pill border px-2.5 py-0.5 text-[11px] font-semibold',
                      dayCtx.badgeClassName,
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        dayCtx.dotClassName,
                      )}
                    />
                    <span>{dayCtx.label}</span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onAddAtDate(date)}
                aria-label={`Tambah jadwal pada ${formatDateLongId(date)}`}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-pill border border-border-default bg-surface-subtle px-3 py-1 text-xs font-semibold text-primary transition hover:border-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tambah</span>
              </button>
            </div>

            <ul className="mt-3 space-y-2.5">
              {segments.map((seg) => {
                const { event } = seg;
                const tone = getScheduleEventToneClasses(event);
                const statusMeta = SCHEDULE_STATUS_META[event.status];
                const timeLabel = formatEventTimeRange(event, timeZone);
                const multiDaySuffix =
                  seg.spanTotal > 1
                    ? ` · Hari ${seg.spanIndex + 1}/${seg.spanTotal}`
                    : '';

                return (
                  <li key={`${date}-${event.id}`}>
                    <button
                      type="button"
                      onClick={() => onSelectEvent(event)}
                      aria-label={`${event.title}, ${formatDateLongId(date)}, ${timeLabel}, status ${statusMeta.label}`}
                      className={cn(
                        'flex w-full cursor-pointer flex-col gap-2 rounded-ds-md border-l-4 px-3.5 py-3 text-left transition hover:opacity-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                        tone.surfaceClassName,
                        tone.accentBarClassName,
                        tone.stateClassName,
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold opacity-90 tabular-nums">
                            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {timeLabel}
                              {multiDaySuffix}
                            </span>
                          </div>
                          <p
                            className={cn(
                              'flex items-center gap-1.5 font-display text-sm font-bold leading-snug break-words',
                              event.status === 'CANCELLED' && 'line-through',
                            )}
                          >
                            {event.status === 'DONE' && (
                              <CheckCircle2
                                className="h-4 w-4 shrink-0 text-success-solid"
                                aria-hidden="true"
                              />
                            )}
                            {event.status === 'CANCELLED' && (
                              <Ban
                                className="h-4 w-4 shrink-0 text-muted"
                                aria-hidden="true"
                              />
                            )}
                            <span className="min-w-0">{event.title}</span>
                          </p>
                        </div>

                        <Badge
                          variant={statusMeta.badgeVariant}
                          className="shrink-0 px-2.5 py-0.5 text-[11px]"
                        >
                          {statusMeta.label}
                        </Badge>
                      </div>

                      {(event.location || event.tags.length > 0) && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {event.location && (
                            <span className="inline-flex min-w-0 items-center gap-1 text-xs opacity-90">
                              <MapPin
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="truncate">{event.location}</span>
                            </span>
                          )}
                          {event.tags.map((tag) => (
                            <TagBadge key={tag.id} tag={tag} size="sm" />
                          ))}
                        </div>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
