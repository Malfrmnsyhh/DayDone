import {
  DEFAULT_SCHEDULE_TIMEZONE,
  type ScheduleEvent,
} from '@daydone/shared';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  resolveActiveCalendarOverview,
  useCalendarDayStatuses,
  useCalendarOverview,
} from '../api/calendar.js';
import { useScheduleEvents } from '../api/schedule.js';
import { useTags } from '../api/tags.js';
import { ErrorState } from '../components/common/error-state.js';
import { ListSkeleton } from '../components/common/loading-skeleton.js';
import { ScheduleAgendaView } from '../components/schedule/schedule-agenda-view.js';
import { resolveScheduleDayCalendarContext } from '../components/schedule/schedule-calendar-context.js';
import { ScheduleEventDetailModal } from '../components/schedule/schedule-event-detail-modal.js';
import { ScheduleEventFormModal } from '../components/schedule/schedule-event-form-modal.js';
import { groupSegmentsByDate } from '../components/schedule/schedule-layout.js';
import { ScheduleMonthView } from '../components/schedule/schedule-month-view.js';
import { ScheduleSidebarPanel } from '../components/schedule/schedule-sidebar-panel.js';
import { ScheduleWeekView } from '../components/schedule/schedule-week-view.js';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import { cn } from '../lib/cn.js';
import { getTodayLocalDateString } from '../lib/date.js';
import {
  AGENDA_RANGE_DAYS,
  buildScheduleSearchParams,
  formatViewRangeLabel,
  getAgendaRangeDates,
  getMondayWeekDates,
  getSixWeekMonthGrid,
  getViewQueryRange,
  parseScheduleUrlParams,
  stepAnchorDate,
  type ScheduleUrlState,
  type ScheduleViewMode,
} from '../lib/schedule-date.js';

const VIEW_TABS: ReadonlyArray<{ id: ScheduleViewMode; label: string }> = [
  { id: 'week', label: 'Minggu' },
  { id: 'month', label: 'Bulan' },
  { id: 'agenda', label: 'Agenda' },
];

function isCompactViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(max-width: 767px)').matches;
}

interface FormModalState {
  isOpen: boolean;
  mode: 'create' | 'edit';
  event: ScheduleEvent | null;
  date: string;
  startTime: string;
  endTime: string;
}

export function SchedulePage() {
  const today = getTodayLocalDateString();
  const timeZone = DEFAULT_SCHEDULE_TIMEZONE;
  const [searchParams, setSearchParams] = useSearchParams();
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(
    isCompactViewport,
  );
  const [isMobilePanelOpen, setIsMobilePanelOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (event: MediaQueryListEvent) =>
      setIsMobileViewport(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const defaultView: ScheduleViewMode = isMobileViewport ? 'agenda' : 'week';

  const urlState = useMemo(
    () => parseScheduleUrlParams(searchParams, today, defaultView),
    [searchParams, today, defaultView],
  );

  useEffect(() => {
    if (!urlState.wasNormalized) return;
    const nextParams = buildScheduleSearchParams(urlState);
    if (nextParams.toString() !== searchParams.toString()) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [urlState, searchParams, setSearchParams]);

  const updateUrlState = useCallback(
    (patch: Partial<ScheduleUrlState>, replace = false) => {
      const next: ScheduleUrlState = {
        view: patch.view ?? urlState.view,
        date: patch.date ?? urlState.date,
        tagId: 'tagId' in patch ? patch.tagId : urlState.tagId,
        status: 'status' in patch ? patch.status : urlState.status,
      };
      setSearchParams(buildScheduleSearchParams(next), { replace });
    },
    [urlState, setSearchParams],
  );

  // Di layar kecil, tampilan Minggu dialihkan otomatis ke Agenda yang nyaman tanpa grid 7 kolom sempit
  const effectiveView: ScheduleViewMode =
    isMobileViewport && urlState.view === 'week' ? 'agenda' : urlState.view;

  const queryRange = useMemo(
    () => getViewQueryRange(effectiveView, urlState.date, timeZone),
    [effectiveView, urlState.date, timeZone],
  );

  const monthGrid = useMemo(
    () => getSixWeekMonthGrid(urlState.date),
    [urlState.date],
  );

  const visibleDates = useMemo(() => {
    if (effectiveView === 'week') return getMondayWeekDates(urlState.date);
    if (effectiveView === 'month') return monthGrid.dates;
    return getAgendaRangeDates(urlState.date, AGENDA_RANGE_DAYS);
  }, [effectiveView, urlState.date, monthGrid.dates]);

  const {
    data: events = [],
    isLoading,
    isError,
    refetch,
  } = useScheduleEvents({
    from: queryRange.from,
    to: queryRange.to,
    status: urlState.status,
    tagId: urlState.tagId,
  });

  const { data: tagsData } = useTags();
  const userTags = useMemo(
    () => (Array.isArray(tagsData) ? tagsData : []),
    [tagsData],
  );

  // Overlay Kalender Magang (opsional & informatif — bila gagal / tanpa periode aktif, halaman tetap normal)
  const visibleMonth = urlState.date.slice(0, 7);
  const { data: rawCalendarOverview } = useCalendarOverview(
    visibleMonth,
    today,
  );
  const activeCalendarOverview = resolveActiveCalendarOverview(
    rawCalendarOverview,
  );
  const { data: rangeDayStatuses } = useCalendarDayStatuses(
    queryRange.startDate,
    queryRange.endDate,
    { enabled: Boolean(activeCalendarOverview) },
  );

  const getDayContext = useCallback(
    (date: string) =>
      resolveScheduleDayCalendarContext(
        date,
        activeCalendarOverview,
        rangeDayStatuses,
      ),
    [activeCalendarOverview, rangeDayStatuses],
  );

  const segmentsByDate = useMemo(
    () => groupSegmentsByDate(events, visibleDates, timeZone),
    [events, visibleDates, timeZone],
  );

  const eventDatesWithItems = useMemo(() => {
    const set = new Set<string>();
    for (const [date, list] of segmentsByDate) {
      if (list.length > 0) set.add(date);
    }
    return set;
  }, [segmentsByDate]);

  const selectedDateSegments = useMemo(
    () => segmentsByDate.get(urlState.date) ?? [],
    [segmentsByDate, urlState.date],
  );

  const [detailEvent, setDetailEvent] = useState<ScheduleEvent | null>(null);
  const activeDetailEvent = useMemo(() => {
    if (!detailEvent) return null;
    return events.find((item) => item.id === detailEvent.id) ?? detailEvent;
  }, [detailEvent, events]);

  const [formState, setFormState] = useState<FormModalState>({
    isOpen: false,
    mode: 'create',
    event: null,
    date: urlState.date,
    startTime: '09:00',
    endTime: '10:00',
  });

  const openCreateModal = useCallback(
    (date: string, startTime = '09:00', endTime = '10:00') => {
      setDetailEvent(null);
      setFormState({
        isOpen: true,
        mode: 'create',
        event: null,
        date,
        startTime,
        endTime,
      });
    },
    [],
  );

  const openEditModal = useCallback(
    (event: ScheduleEvent) => {
      setDetailEvent(null);
      setFormState({
        isOpen: true,
        mode: 'edit',
        event,
        date: urlState.date,
        startTime: '09:00',
        endTime: '10:00',
      });
    },
    [urlState.date],
  );

  const closeFormModal = useCallback(() => {
    setFormState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const rangeLabel = useMemo(
    () => formatViewRangeLabel(effectiveView, urlState.date),
    [effectiveView, urlState.date],
  );

  const activeFilterCount =
    (urlState.tagId ? 1 : 0) + (urlState.status ? 1 : 0);
  const hasActiveFilters = activeFilterCount > 0;

  const clearFilters = useCallback(
    () => updateUrlState({ tagId: undefined, status: undefined }),
    [updateUrlState],
  );

  const sidebarProps = {
    today,
    selectedDate: urlState.date,
    timeZone,
    tags: userTags,
    selectedTagId: urlState.tagId,
    selectedStatus: urlState.status,
    eventDatesWithItems,
    selectedDateSegments,
    getDayContext,
    onSelectDate: (date: string) => updateUrlState({ date }),
    onSelectTag: (tagId?: string) => updateUrlState({ tagId }),
    onSelectStatus: (status?: ScheduleUrlState['status']) =>
      updateUrlState({ status }),
    onClearFilters: clearFilters,
    onSelectEvent: setDetailEvent,
    onAddAtDate: (date: string) => openCreateModal(date),
  };

  return (
    <div className="space-y-5">
      {/* Header Halaman */}
      <header className="flex flex-col gap-4 border-b border-border-subtle pb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
              Jadwal Kegiatan
            </h1>
            <p className="mt-1 text-sm text-muted">
              Rencanakan agenda harian, hubungkan dengan tag, lalu jadikan draft
              logbook saat selesai.
            </p>
          </div>

          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => openCreateModal(urlState.date)}
            className="self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Jadwal</span>
          </Button>
        </div>

        {/* Kontrol Navigasi Rentang & Pilihan View */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center rounded-pill border border-border-default bg-card p-1">
              <button
                type="button"
                aria-label="Rentang sebelumnya"
                onClick={() =>
                  updateUrlState({
                    date: stepAnchorDate(effectiveView, urlState.date, -1),
                  })
                }
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-pill text-secondary transition hover:bg-surface-subtle hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => updateUrlState({ date: today })}
                className="inline-flex h-9 cursor-pointer items-center rounded-pill px-3 text-xs font-semibold text-primary transition hover:bg-surface-subtle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
              >
                Hari Ini
              </button>
              <button
                type="button"
                aria-label="Rentang berikutnya"
                onClick={() =>
                  updateUrlState({
                    date: stepAnchorDate(effectiveView, urlState.date, 1),
                  })
                }
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-pill text-secondary transition hover:bg-surface-subtle hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p
              aria-live="polite"
              className="font-display text-base font-bold text-primary sm:text-lg"
            >
              {rangeLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Tombol buka/tutup Kalender Mini & Filter di mobile/tablet (< lg) */}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-expanded={isMobilePanelOpen}
              aria-controls="mobile-schedule-panel"
              onClick={() => setIsMobilePanelOpen((prev) => !prev)}
              className="lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kalender &amp; Filter</span>
              {activeFilterCount > 0 && (
                <Badge
                  variant="periwinkle"
                  className="px-1.5 py-0 text-[10px] tabular-nums"
                >
                  {activeFilterCount}
                </Badge>
              )}
            </Button>

            <div
              role="group"
              aria-label="Pilih tampilan jadwal"
              className="inline-flex items-center rounded-pill border border-border-default bg-card p-1"
            >
              {VIEW_TABS.map((tab) => {
                const isSelected = effectiveView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => updateUrlState({ view: tab.id })}
                    className={cn(
                      'min-h-[36px] cursor-pointer rounded-pill px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                      isSelected
                        ? 'bg-selected-bg text-selected-ink shadow-2xs'
                        : 'text-secondary hover:bg-surface-subtle hover:text-primary',
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {isMobileViewport && urlState.view === 'week' && (
          <p className="text-xs text-muted">
            Pada layar kecil, tampilan Agenda digunakan otomatis agar daftar jadwal
            tetap nyaman dibaca tanpa grid sempit.
          </p>
        )}
      </header>

      {/* Panel Mobile Collapsible (< lg): Kalender Mini & Filter */}
      {isMobilePanelOpen && (
        <div id="mobile-schedule-panel" className="lg:hidden">
          <ScheduleSidebarPanel {...sidebarProps} />
        </div>
      )}

      {/* Komposisi Utama Desktop (Panel Kiri 296px + View Aktif di Kanan) */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <aside
          aria-label="Kalender mini dan filter jadwal"
          className="hidden lg:block lg:w-[296px] lg:shrink-0"
        >
          <ScheduleSidebarPanel {...sidebarProps} />
        </aside>

        <div className="min-w-0 flex-1 space-y-4">
          {isLoading && (
            <ListSkeleton count={4} label="Memuat jadwal kegiatan..." />
          )}

          {isError && (
            <ErrorState
              title="Gagal Memuat Jadwal"
              message="Tidak dapat mengambil daftar jadwal untuk rentang ini. Silakan coba muat ulang."
              onRetry={() => refetch()}
            />
          )}

          {!isLoading && !isError && effectiveView === 'week' && (
            <ScheduleWeekView
              weekDates={visibleDates}
              segmentsByDate={segmentsByDate}
              today={today}
              selectedDate={urlState.date}
              timeZone={timeZone}
              hasEvents={events.length > 0}
              hasActiveFilters={hasActiveFilters}
              getDayContext={getDayContext}
              onSelectDate={(date) => updateUrlState({ date })}
              onSelectEvent={setDetailEvent}
              onSlotClick={(date, startTime, endTime) =>
                openCreateModal(date, startTime, endTime)
              }
              onClearFilters={clearFilters}
            />
          )}

          {!isLoading && !isError && effectiveView === 'month' && (
            <ScheduleMonthView
              month={monthGrid.month}
              dates={monthGrid.dates}
              segmentsByDate={segmentsByDate}
              today={today}
              selectedDate={urlState.date}
              timeZone={timeZone}
              hasEvents={events.length > 0}
              hasActiveFilters={hasActiveFilters}
              getDayContext={getDayContext}
              onSelectDate={(date) => updateUrlState({ date })}
              onOpenDateAgenda={(date) =>
                updateUrlState({ view: 'agenda', date })
              }
              onSelectEvent={setDetailEvent}
              onAddAtDate={(date) => openCreateModal(date)}
              onClearFilters={clearFilters}
            />
          )}

          {!isLoading && !isError && effectiveView === 'agenda' && (
            <ScheduleAgendaView
              dates={visibleDates}
              segmentsByDate={segmentsByDate}
              today={today}
              selectedDate={urlState.date}
              timeZone={timeZone}
              rangeLabel={rangeLabel}
              getDayContext={getDayContext}
              hasActiveFilters={hasActiveFilters}
              onSelectEvent={setDetailEvent}
              onAddAtDate={(date) => openCreateModal(date)}
              onClearFilters={clearFilters}
            />
          )}
        </div>
      </div>

      <ScheduleEventFormModal
        isOpen={formState.isOpen}
        mode={formState.mode}
        initialEvent={formState.event}
        initialDate={formState.date}
        initialStartTime={formState.startTime}
        initialEndTime={formState.endTime}
        defaultTimeZone={timeZone}
        tags={userTags}
        existingEvents={events}
        onClose={closeFormModal}
      />

      <ScheduleEventDetailModal
        event={activeDetailEvent}
        availableTags={userTags}
        today={today}
        onClose={() => setDetailEvent(null)}
        onEdit={openEditModal}
        onEventUpdated={(updated) => setDetailEvent(updated)}
      />
    </div>
  );
}
