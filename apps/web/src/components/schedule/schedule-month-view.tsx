import type { ScheduleEvent } from '@daydone/shared';
import { Ban, CheckCircle2, Plus } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import {
  formatDateLongId,
  formatEventTimeRange,
  isoToZonedParts,
} from '../../lib/schedule-date.js';
import { Button } from '../ui/button.js';
import { Card } from '../ui/card.js';
import type { ScheduleDayCalendarContext } from './schedule-calendar-context.js';
import type { ScheduleDaySegment } from './schedule-layout.js';
import {
  getScheduleEventToneClasses,
  SCHEDULE_STATUS_META,
} from './schedule-style.js';

const WEEKDAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;
const MAX_VISIBLE_EVENTS_PER_CELL = 3;

export interface ScheduleMonthViewProps {
  month: string;
  dates: readonly string[];
  segmentsByDate: Map<string, ScheduleDaySegment[]>;
  today: string;
  selectedDate: string;
  timeZone: string;
  hasEvents: boolean;
  hasActiveFilters: boolean;
  getDayContext: (date: string) => ScheduleDayCalendarContext | null;
  onSelectDate: (date: string) => void;
  onOpenDateAgenda: (date: string) => void;
  onSelectEvent: (event: ScheduleEvent) => void;
  onAddAtDate: (date: string) => void;
  onClearFilters?: () => void;
}

export function ScheduleMonthView({
  month,
  dates,
  segmentsByDate,
  today,
  selectedDate,
  timeZone,
  hasEvents,
  hasActiveFilters,
  getDayContext,
  onSelectDate,
  onOpenDateAgenda,
  onSelectEvent,
  onAddAtDate,
  onClearFilters,
}: ScheduleMonthViewProps) {
  return (
    <Card
      variant="white"
      radius="bento"
      data-testid="schedule-month-view"
      className="min-w-0 overflow-hidden"
    >
      {!hasEvents && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle/60 px-4 py-2.5 text-xs">
          <p className="font-medium text-secondary">
            {hasActiveFilters
              ? 'Tidak ada jadwal yang cocok dengan filter aktif pada rentang bulan ini.'
              : 'Belum ada jadwal pada rentang 6 minggu ini.'}
          </p>
          <div className="flex items-center gap-2">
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
              variant="soft-periwinkle"
              size="sm"
              onClick={() => onAddAtDate(selectedDate)}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah Jadwal</span>
            </Button>
          </div>
        </div>
      )}

      {/* Header nama hari Senin–Minggu */}
      <div className="grid grid-cols-7 border-b border-border-subtle bg-surface-subtle/50">
        {WEEKDAY_HEADERS.map((label) => (
          <div
            key={label}
            className="px-2 py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-muted"
          >
            {label}
          </div>
        ))}
      </div>

      {/* Grid 6 minggu (42 sel) */}
      <div className="grid grid-cols-7">
        {dates.map((date, idx) => {
          const isCurrentMonth = date.slice(0, 7) === month;
          const isToday = date === today;
          const isSelected = date === selectedDate;
          const dayNum = Number(date.slice(8, 10));
          const segments = segmentsByDate.get(date) ?? [];
          const visibleSegments = segments.slice(0, MAX_VISIBLE_EVENTS_PER_CELL);
          const overflowCount = Math.max(
            0,
            segments.length - MAX_VISIBLE_EVENTS_PER_CELL,
          );
          const dayCtx = getDayContext(date);
          const dateLong = formatDateLongId(date);

          return (
            <div
              key={date}
              data-testid={`month-cell-${date}`}
              className={cn(
                'flex min-h-[112px] min-w-0 flex-col gap-1 border-b border-border-subtle/70 p-1.5 transition',
                idx % 7 !== 0 && 'border-l border-border-subtle/70',
                !isCurrentMonth && 'bg-surface-subtle/40 opacity-75',
                isSelected && 'bg-selected-bg/5 ring-1 ring-inset ring-selected-border',
              )}
            >
              {/* Baris tanggal & badge konteks Kalender Magang */}
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => onSelectDate(date)}
                  aria-current={isToday ? 'date' : undefined}
                  aria-pressed={isSelected}
                  aria-label={`${dateLong}${isToday ? ', hari ini' : ''}${dayCtx ? `, ${dayCtx.label}` : ''}, ${segments.length} jadwal`}
                  className={cn(
                    'inline-flex h-7 min-w-[28px] cursor-pointer items-center justify-center rounded-pill border px-1.5 text-xs font-bold tabular-nums transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                    isToday
                      ? 'border-calendar-today-border bg-calendar-today-bg text-calendar-today-ink ring-1 ring-calendar-today-border/40'
                      : isSelected
                        ? 'border-selected-border bg-selected-bg text-selected-ink'
                        : isCurrentMonth
                          ? 'border-transparent text-primary hover:bg-surface-subtle'
                          : 'border-transparent text-muted hover:bg-surface-subtle',
                  )}
                >
                  {dayNum}
                </button>

                {dayCtx && (
                  <span
                    className={cn(
                      'max-w-[58%] truncate rounded-pill border px-1.5 py-0.5 text-[9px] font-semibold leading-none',
                      dayCtx.badgeClassName,
                    )}
                  >
                    {dayCtx.shortLabel}
                  </span>
                )}
              </div>

              {/* Maksimal 3 jadwal ringkas */}
              <div className="flex flex-1 flex-col gap-1">
                {visibleSegments.map((seg) => {
                  const { event } = seg;
                  const tone = getScheduleEventToneClasses(event);
                  const statusMeta = SCHEDULE_STATUS_META[event.status];
                  const timeLabel = formatEventTimeRange(event, timeZone);
                  const shortTime = event.allDay
                    ? 'Harian'
                    : isoToZonedParts(event.startAt, timeZone).time;

                  return (
                    <button
                      key={`${date}-m-${event.id}`}
                      type="button"
                      onClick={() => onSelectEvent(event)}
                      aria-label={`${event.title}, ${dateLong}, ${timeLabel}, status ${statusMeta.label}`}
                      className={cn(
                        'flex w-full min-w-0 cursor-pointer items-center gap-1 rounded-ds-xs border-l-3 px-1.5 py-0.5 text-left text-[11px] leading-tight transition hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                        tone.surfaceClassName,
                        tone.accentBarClassName,
                        tone.stateClassName,
                      )}
                    >
                      {event.status === 'DONE' && (
                        <CheckCircle2
                          className="h-3 w-3 shrink-0 text-success-solid"
                          aria-hidden="true"
                        />
                      )}
                      {event.status === 'CANCELLED' && (
                        <Ban
                          className="h-3 w-3 shrink-0 text-muted"
                          aria-hidden="true"
                        />
                      )}
                      <span className="shrink-0 text-[10px] font-semibold opacity-80 tabular-nums">
                        {shortTime}
                      </span>
                      <span
                        className={cn(
                          'truncate font-semibold',
                          event.status === 'CANCELLED' && 'line-through',
                        )}
                      >
                        {event.title}
                      </span>
                    </button>
                  );
                })}

                {overflowCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenDateAgenda(date)}
                    className="mt-auto w-full cursor-pointer rounded-ds-xs px-1.5 py-0.5 text-left text-[11px] font-bold text-accent transition hover:bg-surface-subtle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    +{overflowCount} jadwal lainnya
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
