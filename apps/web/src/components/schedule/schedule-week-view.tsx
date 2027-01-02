import type { ScheduleEvent } from '@daydone/shared';
import { Ban, CheckCircle2, MapPin, Plus } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../lib/cn.js';
import {
  formatDateLongId,
  formatEventTimeRange,
  formatWeekdayShortId,
  isoToZonedParts,
} from '../../lib/schedule-date.js';
import { Button } from '../ui/button.js';
import { Card } from '../ui/card.js';
import type { ScheduleDayCalendarContext } from './schedule-calendar-context.js';
import {
  layoutOverlappingTimedSegments,
  WEEK_GRID_HOURS,
  WEEK_HOUR_HEIGHT_PX,
  type ScheduleDaySegment,
} from './schedule-layout.js';
import {
  getScheduleEventToneClasses,
  SCHEDULE_STATUS_META,
} from './schedule-style.js';

const GRID_TOTAL_HEIGHT_PX = WEEK_GRID_HOURS.length * WEEK_HOUR_HEIGHT_PX;
const DEFAULT_SCROLL_HOUR = 7;

function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

function getSlotEndTime(hour: number): string {
  if (hour >= 23) return '23:59';
  return `${String(hour + 1).padStart(2, '0')}:00`;
}

export interface ScheduleWeekViewProps {
  weekDates: readonly string[];
  segmentsByDate: Map<string, ScheduleDaySegment[]>;
  today: string;
  selectedDate: string;
  timeZone: string;
  hasEvents: boolean;
  hasActiveFilters: boolean;
  getDayContext: (date: string) => ScheduleDayCalendarContext | null;
  onSelectDate: (date: string) => void;
  onSelectEvent: (event: ScheduleEvent) => void;
  onSlotClick: (date: string, startTime: string, endTime: string) => void;
  onClearFilters?: () => void;
}

export function ScheduleWeekView({
  weekDates,
  segmentsByDate,
  today,
  selectedDate,
  timeZone,
  hasEvents,
  hasActiveFilters,
  getDayContext,
  onSelectDate,
  onSelectEvent,
  onSlotClick,
  onClearFilters,
}: ScheduleWeekViewProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [nowIso, setNowIso] = useState(() => new Date().toISOString());

  // Gulir awal ke pukul 07:00 agar jam kerja langsung terlihat sambil tetap menjaga akses penuh 00:00–24:00
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = DEFAULT_SCROLL_HOUR * WEEK_HOUR_HEIGHT_PX - 12;
    }
  }, []);

  // Perbarui indikator garis waktu saat ini tiap menit
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowIso(new Date().toISOString());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const nowParts = useMemo(
    () => isoToZonedParts(nowIso, timeZone),
    [nowIso, timeZone],
  );
  const currentTimeTopPx = (nowParts.totalMinutes / 60) * WEEK_HOUR_HEIGHT_PX;

  const hasAnyBanner = useMemo(
    () =>
      weekDates.some((date) =>
        (segmentsByDate.get(date) ?? []).some((seg) => seg.isAllDayBanner),
      ),
    [weekDates, segmentsByDate],
  );

  return (
    <Card
      variant="white"
      radius="bento"
      data-testid="schedule-week-view"
      className="min-w-0 overflow-hidden"
    >
      {/* Info kosong yang ramah tanpa menutup slot grid yang tetap bisa diklik */}
      {!hasEvents && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle/60 px-4 py-2.5 text-xs">
          <p className="font-medium text-secondary">
            {hasActiveFilters
              ? 'Tidak ada jadwal yang cocok dengan filter aktif minggu ini.'
              : 'Belum ada jadwal pada minggu ini. Klik slot jam mana saja atau tombol Tambah Jadwal.'}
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
              onClick={() => onSlotClick(selectedDate, '09:00', '10:00')}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tambah Jadwal</span>
            </Button>
          </div>
        </div>
      )}

      {/* Header 7 hari (Senin–Minggu) */}
      <div className="grid grid-cols-[52px_repeat(7,minmax(0,1fr))] border-b border-border-subtle bg-card">
        <div className="flex items-end justify-center px-1 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
          Jam
        </div>

        {weekDates.map((date) => {
          const isToday = date === today;
          const isSelected = date === selectedDate;
          const dayNum = Number(date.slice(8, 10));
          const weekdayLabel = formatWeekdayShortId(date);
          const dayCtx = getDayContext(date);

          return (
            <button
              key={date}
              type="button"
              onClick={() => onSelectDate(date)}
              aria-current={isToday ? 'date' : undefined}
              aria-pressed={isSelected}
              aria-label={`${formatDateLongId(date)}${isToday ? ', hari ini' : ''}${dayCtx ? `, ${dayCtx.label}` : ''}`}
              className={cn(
                'flex min-w-0 cursor-pointer flex-col items-center gap-1 border-l border-border-subtle/70 px-1 py-2.5 text-center transition hover:bg-surface-subtle/70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent',
                isSelected && 'bg-surface-subtle/70',
              )}
            >
              <span className="text-[11px] font-semibold uppercase text-muted">
                {weekdayLabel}
              </span>
              <span
                className={cn(
                  'inline-flex h-7 w-7 items-center justify-center rounded-pill border text-xs font-bold tabular-nums',
                  isToday
                    ? 'border-calendar-today-border bg-calendar-today-bg text-calendar-today-ink ring-1 ring-calendar-today-border/40'
                    : isSelected
                      ? 'border-selected-border bg-selected-bg text-selected-ink'
                      : 'border-transparent text-primary',
                )}
              >
                {dayNum}
              </span>
              {dayCtx && (
                <span
                  className={cn(
                    'max-w-full truncate rounded-pill border px-1.5 py-0.5 text-[10px] font-semibold leading-none',
                    dayCtx.badgeClassName,
                  )}
                >
                  {dayCtx.shortLabel}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Strip All-Day & Multi-Hari di atas grid jam */}
      {hasAnyBanner && (
        <div
          data-testid="week-allday-strip"
          className="grid grid-cols-[52px_repeat(7,minmax(0,1fr))] border-b border-border-subtle bg-surface-subtle/40"
        >
          <div className="flex items-start justify-center px-1 py-2 text-[10px] font-semibold leading-tight text-muted">
            Harian
          </div>

          {weekDates.map((date) => {
            const banners = (segmentsByDate.get(date) ?? []).filter(
              (seg) => seg.isAllDayBanner,
            );

            return (
              <div
                key={`banner-${date}`}
                className="min-w-0 space-y-1 border-l border-border-subtle/70 p-1"
              >
                {banners.map((seg) => {
                  const { event } = seg;
                  const tone = getScheduleEventToneClasses(event);
                  const statusMeta = SCHEDULE_STATUS_META[event.status];
                  const timeLabel = formatEventTimeRange(event, timeZone);

                  return (
                    <button
                      key={`${date}-banner-${event.id}`}
                      type="button"
                      onClick={() => onSelectEvent(event)}
                      aria-label={`${event.title}, ${formatDateLongId(date)}, ${timeLabel}, status ${statusMeta.label}`}
                      className={cn(
                        'flex w-full min-w-0 cursor-pointer items-center gap-1 rounded-ds-xs border-l-3 px-1.5 py-1 text-left text-[11px] font-semibold leading-tight transition hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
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
                      <span
                        className={cn(
                          'truncate',
                          event.status === 'CANCELLED' && 'line-through',
                        )}
                      >
                        {seg.startsBeforeDay ? '← ' : ''}
                        {event.title}
                        {seg.endsAfterDay ? ' →' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* Grid Jam Penuh 00:00–24:00 (scrollable) */}
      <div
        ref={scrollContainerRef}
        className="max-h-[680px] overflow-y-auto overscroll-contain"
      >
        <div
          className="grid grid-cols-[52px_repeat(7,minmax(0,1fr))]"
          style={{ height: `${GRID_TOTAL_HEIGHT_PX}px` }}
        >
          {/* Sumbu jam kiri */}
          <div className="relative bg-card">
            {WEEK_GRID_HOURS.map((hour) => (
              <div
                key={hour}
                style={{ height: `${WEEK_HOUR_HEIGHT_PX}px` }}
                className="flex items-start justify-end pr-2 pt-0.5 text-[10px] font-medium text-muted tabular-nums"
              >
                {formatHourLabel(hour)}
              </div>
            ))}
          </div>

          {/* 7 Kolom Hari */}
          {weekDates.map((date) => {
            const daySegments = segmentsByDate.get(date) ?? [];
            const positioned = layoutOverlappingTimedSegments(
              daySegments,
              WEEK_HOUR_HEIGHT_PX,
            );
            const isToday = date === today;
            const dateLong = formatDateLongId(date);

            return (
              <div
                key={`col-${date}`}
                data-testid={`week-day-col-${date}`}
                className={cn(
                  'relative min-w-0 border-l border-border-subtle/70',
                  isToday && 'bg-calendar-today-bg/20',
                )}
                style={{ height: `${GRID_TOTAL_HEIGHT_PX}px` }}
              >
                {/* Slot jam klik & fokus keyboard */}
                {WEEK_GRID_HOURS.map((hour) => {
                  const startStr = formatHourLabel(hour);
                  const endStr = getSlotEndTime(hour);
                  return (
                    <button
                      key={hour}
                      type="button"
                      onClick={() => onSlotClick(date, startStr, endStr)}
                      aria-label={`Tambah jadwal pada ${dateLong} pukul ${startStr}`}
                      style={{ height: `${WEEK_HOUR_HEIGHT_PX}px` }}
                      className="block w-full cursor-pointer border-b border-border-subtle/50 text-left transition hover:bg-accent/5 focus-visible:z-10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                    />
                  );
                })}

                {/* Garis waktu saat ini pada hari berjalan */}
                {isToday && (
                  <div
                    data-testid="week-current-time-line"
                    aria-label={`Waktu saat ini ${nowParts.time}`}
                    style={{ top: `${currentTimeTopPx}px` }}
                    className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                  >
                    <span
                      aria-hidden="true"
                      className="-ml-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-danger-solid"
                    />
                    <span
                      aria-hidden="true"
                      className="h-0.5 flex-1 bg-danger-solid"
                    />
                  </div>
                )}

                {/* Kartu jadwal berjam (mendukung overlap berdampingan) */}
                {positioned.map((seg) => {
                  const { event } = seg;
                  const tone = getScheduleEventToneClasses(event);
                  const statusMeta = SCHEDULE_STATUS_META[event.status];
                  const timeLabel = formatEventTimeRange(event, timeZone);
                  const showExtra = seg.heightPx >= 56;

                  return (
                    <div
                      key={`timed-${date}-${event.id}`}
                      style={{
                        top: `${seg.topPx}px`,
                        height: `${seg.heightPx}px`,
                        left: `${seg.leftPercent}%`,
                        width: `${seg.widthPercent}%`,
                      }}
                      className="absolute z-10 px-0.5 py-0.5"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectEvent(event);
                        }}
                        aria-label={`${event.title}, ${dateLong}, ${timeLabel}, status ${statusMeta.label}`}
                        className={cn(
                          'flex h-full w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-ds-xs border-l-3 px-1.5 py-1 text-left shadow-2xs transition hover:brightness-97 focus-visible:z-30 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                          tone.surfaceClassName,
                          tone.accentBarClassName,
                          tone.stateClassName,
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-1">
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
                          <span
                            className={cn(
                              'truncate text-[11px] font-bold leading-tight',
                              event.status === 'CANCELLED' && 'line-through',
                            )}
                          >
                            {event.title}
                          </span>
                        </div>

                        <span className="truncate text-[10px] font-medium leading-tight opacity-85 tabular-nums">
                          {timeLabel}
                        </span>

                        {showExtra && event.location && (
                          <span className="mt-0.5 flex min-w-0 items-center gap-0.5 truncate text-[10px] opacity-80">
                            <MapPin
                              className="h-2.5 w-2.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">{event.location}</span>
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
