import { DEFAULT_SCHEDULE_TIMEZONE } from '@daydone/shared';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useScheduleEvents } from '../api/schedule.js';
import { ErrorState } from '../components/common/error-state.js';
import { ListSkeleton } from '../components/common/loading-skeleton.js';
import { Button } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import { cn } from '../lib/cn.js';
import { getTodayLocalDateString } from '../lib/date.js';
import {
  buildScheduleSearchParams,
  formatViewRangeLabel,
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

export function SchedulePage() {
  const today = getTodayLocalDateString();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(
    isCompactViewport,
  );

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

  // Normalisasi parameter URL tidak valid tanpa menambah entri history baru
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

  const effectiveView: ScheduleViewMode =
    isMobileViewport && urlState.view === 'week' ? 'agenda' : urlState.view;

  const queryRange = useMemo(
    () => getViewQueryRange(effectiveView, urlState.date, DEFAULT_SCHEDULE_TIMEZONE),
    [effectiveView, urlState.date],
  );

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

  const rangeLabel = useMemo(
    () => formatViewRangeLabel(effectiveView, urlState.date),
    [effectiveView, urlState.date],
  );

  return (
    <div className="space-y-6">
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

          <Button type="button" variant="primary" size="md">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Jadwal</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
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

          <div
            role="group"
            aria-label="Pilih tampilan jadwal"
            className="inline-flex items-center rounded-pill border border-border-default bg-card p-1"
          >
            {VIEW_TABS.map((tab) => {
              const isSelected = urlState.view === tab.id;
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
      </header>

      {isLoading && <ListSkeleton count={4} label="Memuat jadwal kegiatan..." />}

      {isError && (
        <ErrorState
          title="Gagal Memuat Jadwal"
          message="Tidak dapat mengambil daftar jadwal untuk rentang ini. Silakan coba muat ulang."
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && (
        <Card variant="white" radius="bento" className="p-6">
          <p className="text-sm text-secondary">
            {events.length} jadwal ditemukan pada rentang {rangeLabel}.
          </p>
        </Card>
      )}
    </div>
  );
}
