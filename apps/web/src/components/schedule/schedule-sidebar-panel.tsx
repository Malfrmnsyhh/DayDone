import {
  SCHEDULE_EVENT_STATUSES,
  type ScheduleEvent,
  type ScheduleEventStatus,
  type TagItem,
} from '@daydone/shared';
import {
  ChevronLeft,
  ChevronRight,
  FilterX,
  Plus,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { cn } from '../../lib/cn.js';
import {
  formatDateLongId,
  formatEventTimeRange,
  formatYmdIndonesian,
  getSixWeekMonthGrid,
  shiftYmdByMonths,
} from '../../lib/schedule-date.js';
import { TAG_DOT_CLASSES } from '../tags/tag-badge.js';
import { Button } from '../ui/button.js';
import { Card } from '../ui/card.js';
import type { ScheduleDayCalendarContext } from './schedule-calendar-context.js';
import type { ScheduleDaySegment } from './schedule-layout.js';
import { SCHEDULE_STATUS_META } from './schedule-style.js';

const MINI_WEEKDAYS = ['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'] as const;

export interface ScheduleSidebarPanelProps {
  today: string;
  selectedDate: string;
  timeZone: string;
  tags: readonly TagItem[];
  selectedTagId?: string;
  selectedStatus?: ScheduleEventStatus;
  eventDatesWithItems: ReadonlySet<string>;
  selectedDateSegments: readonly ScheduleDaySegment[];
  getDayContext: (date: string) => ScheduleDayCalendarContext | null;
  onSelectDate: (date: string) => void;
  onSelectTag: (tagId?: string) => void;
  onSelectStatus: (status?: ScheduleEventStatus) => void;
  onClearFilters: () => void;
  onSelectEvent: (event: ScheduleEvent) => void;
  onAddAtDate: (date: string) => void;
}

export function ScheduleSidebarPanel({
  today,
  selectedDate,
  timeZone,
  tags,
  selectedTagId,
  selectedStatus,
  eventDatesWithItems,
  selectedDateSegments,
  getDayContext,
  onSelectDate,
  onSelectTag,
  onSelectStatus,
  onClearFilters,
  onSelectEvent,
  onAddAtDate,
}: ScheduleSidebarPanelProps) {
  const [miniAnchor, setMiniAnchor] = useState(selectedDate);

  // Sinkronkan bulan mini calendar saat pengguna berpindah bulan di view utama
  useEffect(() => {
    if (selectedDate.slice(0, 7) !== miniAnchor.slice(0, 7)) {
      setMiniAnchor(selectedDate);
    }
  }, [selectedDate, miniAnchor]);

  const miniGrid = useMemo(() => getSixWeekMonthGrid(miniAnchor), [miniAnchor]);
  const miniMonthLabel = useMemo(
    () =>
      formatYmdIndonesian(`${miniGrid.month}-01`, {
        month: 'long',
        year: 'numeric',
      }),
    [miniGrid.month],
  );

  const selectedDayContext = getDayContext(selectedDate);
  const hasActiveFilters = Boolean(selectedTagId || selectedStatus);

  return (
    <div className="space-y-4">
      {/* Mini Calendar Bulanan */}
      <Card variant="white" radius="bento" className="p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-primary">
            {miniMonthLabel}
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Bulan sebelumnya di kalender mini"
              onClick={() => setMiniAnchor((prev) => shiftYmdByMonths(prev, -1))}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-pill text-secondary transition hover:bg-surface-subtle hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Bulan berikutnya di kalender mini"
              onClick={() => setMiniAnchor((prev) => shiftYmdByMonths(prev, 1))}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-pill text-secondary transition hover:bg-surface-subtle hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-0.5 text-center">
          {MINI_WEEKDAYS.map((day) => (
            <span
              key={day}
              className="py-1 text-[10px] font-bold uppercase text-muted"
            >
              {day}
            </span>
          ))}

          {miniGrid.dates.map((date) => {
            const inMonth = date.slice(0, 7) === miniGrid.month;
            const isToday = date === today;
            const isSelected = date === selectedDate;
            const hasSchedule = eventDatesWithItems.has(date);
            const dayCtx = getDayContext(date);
            const dayNum = Number(date.slice(8, 10));

            return (
              <button
                key={`mini-${date}`}
                type="button"
                onClick={() => onSelectDate(date)}
                aria-current={isToday ? 'date' : undefined}
                aria-pressed={isSelected}
                aria-label={`${formatDateLongId(date)}${isToday ? ', hari ini' : ''}${hasSchedule ? ', ada jadwal' : ''}${dayCtx ? `, ${dayCtx.label}` : ''}`}
                className={cn(
                  'relative flex h-9 w-full cursor-pointer flex-col items-center justify-center rounded-ds-xs border text-xs font-semibold tabular-nums transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                  isSelected
                    ? 'border-selected-border bg-selected-bg text-selected-ink shadow-2xs'
                    : isToday
                      ? 'border-calendar-today-border bg-calendar-today-bg text-calendar-today-ink'
                      : inMonth
                        ? 'border-transparent text-primary hover:bg-surface-subtle'
                        : 'border-transparent text-muted opacity-55 hover:bg-surface-subtle',
                )}
              >
                <span className="leading-none">{dayNum}</span>
                <span className="mt-0.5 flex items-center gap-0.5">
                  {hasSchedule && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        isSelected ? 'bg-selected-ink' : 'bg-accent',
                      )}
                    />
                  )}
                  {dayCtx && dayCtx.kind !== 'WORKDAY' && dayCtx.kind !== 'OUTSIDE_PERIOD' && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'h-1 w-1 rounded-full',
                        isSelected ? 'bg-selected-ink/80' : dayCtx.dotClassName,
                      )}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Ringkasan Tanggal Terpilih & Konteks Kalender Magang */}
      <Card variant="white" radius="bento" className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Tanggal Terpilih
            </p>
            <h2 className="mt-0.5 font-display text-sm font-bold text-primary">
              {formatDateLongId(selectedDate)}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onAddAtDate(selectedDate)}
            aria-label={`Tambah jadwal pada ${formatDateLongId(selectedDate)}`}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-pill border border-border-default bg-surface-subtle text-primary transition hover:border-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Konteks Kalender Magang (informatif, non-blocking) */}
        {selectedDayContext && (
          <div
            data-testid="selected-date-calendar-context"
            className={cn(
              'rounded-ds-sm border px-3 py-2 text-xs',
              selectedDayContext.badgeClassName,
            )}
          >
            <div className="flex items-center gap-1.5 font-bold">
              <span
                aria-hidden="true"
                className={cn(
                  'h-2 w-2 shrink-0 rounded-full',
                  selectedDayContext.dotClassName,
                )}
              />
              <span>Kalender Magang: {selectedDayContext.label}</span>
            </div>
            {selectedDayContext.note && (
              <p className="mt-1 text-[11px] opacity-90">
                {selectedDayContext.note}
              </p>
            )}
            {selectedDayContext.isExempt && (
              <p className="mt-1 text-[11px] opacity-85">
                Bersifat informatif — jadwal kegiatan tetap boleh dibuat.
              </p>
            )}
          </div>
        )}

        {/* Daftar ringkas jadwal pada tanggal terpilih */}
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-secondary tabular-nums">
            {selectedDateSegments.length} jadwal pada tanggal ini
          </p>
          {selectedDateSegments.length === 0 ? (
            <p className="text-xs text-muted">
              Belum ada agenda terjadwal. Klik tombol + untuk menambahkan.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {selectedDateSegments.slice(0, 4).map((seg) => (
                <li key={`sum-${seg.event.id}`}>
                  <button
                    type="button"
                    onClick={() => onSelectEvent(seg.event)}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-ds-xs border border-border-subtle bg-surface-subtle/60 px-2.5 py-1.5 text-left text-xs transition hover:border-accent/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <span
                      className={cn(
                        'truncate font-semibold text-primary',
                        seg.event.status === 'CANCELLED' &&
                          'text-muted line-through',
                      )}
                    >
                      {seg.event.title}
                    </span>
                    <span className="shrink-0 text-[11px] text-muted tabular-nums">
                      {formatEventTimeRange(seg.event, timeZone)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      {/* Filter Tag & Status */}
      <Card variant="white" radius="bento" className="space-y-4 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-primary">
            Filter Jadwal
          </h2>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onClearFilters}
              className="min-h-[32px] px-3 py-1 text-[11px]"
            >
              <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bersihkan Filter</span>
            </Button>
          )}
        </div>

        {/* Filter Status */}
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Status
          </p>
          <div
            role="group"
            aria-label="Filter status jadwal"
            className="flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              aria-pressed={!selectedStatus}
              onClick={() => onSelectStatus(undefined)}
              className={cn(
                'min-h-[34px] cursor-pointer rounded-pill border px-3 py-1 text-xs font-semibold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                !selectedStatus
                  ? 'border-selected-border bg-selected-bg text-selected-ink'
                  : 'border-border-default bg-card text-secondary hover:bg-surface-subtle hover:text-primary',
              )}
            >
              Semua
            </button>
            {SCHEDULE_EVENT_STATUSES.map((st) => {
              const isSelected = selectedStatus === st;
              return (
                <button
                  key={st}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectStatus(isSelected ? undefined : st)}
                  className={cn(
                    'min-h-[34px] cursor-pointer rounded-pill border px-3 py-1 text-xs font-semibold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                    isSelected
                      ? 'border-selected-border bg-selected-bg text-selected-ink'
                      : 'border-border-default bg-card text-secondary hover:bg-surface-subtle hover:text-primary',
                  )}
                >
                  {SCHEDULE_STATUS_META[st].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Tag */}
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Tag Kegiatan
          </p>
          {tags.length === 0 ? (
            <p className="text-xs text-muted">
              Belum ada tag untuk difilter.
            </p>
          ) : (
            <div
              role="group"
              aria-label="Filter tag jadwal"
              className="flex flex-wrap gap-1.5"
            >
              <button
                type="button"
                aria-pressed={!selectedTagId}
                onClick={() => onSelectTag(undefined)}
                className={cn(
                  'min-h-[34px] cursor-pointer rounded-pill border px-3 py-1 text-xs font-semibold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                  !selectedTagId
                    ? 'border-selected-border bg-selected-bg text-selected-ink'
                    : 'border-border-default bg-card text-secondary hover:bg-surface-subtle hover:text-primary',
                )}
              >
                Semua tag
              </button>
              {tags.map((tag) => {
                const isSelected = selectedTagId === tag.id;
                return (
                  <button
                    key={tag.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectTag(isSelected ? undefined : tag.id)}
                    className={cn(
                      'inline-flex min-h-[34px] max-w-full cursor-pointer items-center gap-1.5 rounded-pill border px-3 py-1 text-xs font-semibold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                      isSelected
                        ? 'border-selected-border bg-selected-bg text-selected-ink'
                        : 'border-border-default bg-card text-secondary hover:bg-surface-subtle hover:text-primary',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'h-2 w-2 shrink-0 rounded-full',
                        TAG_DOT_CLASSES[tag.color] ?? TAG_DOT_CLASSES.periwinkle,
                      )}
                    />
                    <span className="truncate">{tag.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
