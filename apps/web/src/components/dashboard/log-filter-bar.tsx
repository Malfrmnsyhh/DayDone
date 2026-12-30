import { Calendar, Search, Tag, X } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTags } from '../../api/tags.js';
import { cn } from '../../lib/cn.js';
import {
  formatShortDateIndonesian,
  getCurrentLocalMonthString,
  getCurrentWeekDates,
  getTodayLocalDateString,
  isValidLocalDateString,
} from '../../lib/date.js';
import {
  MAX_LOG_SEARCH_LENGTH,
  parseSearchParam,
  parseTagIdParam,
} from '../../lib/log-list-params.js';

interface LogFilterBarProps {
  /**
   * Tampilkan pemilih tag (?tagId=). Dimatikan di halaman koleksi tag
   * (/tags/:id) karena tag-nya sudah ditentukan oleh rute.
   */
  showTagFilter?: boolean;
  /** Aktifkan posisi sticky ringan di desktop (>= 1024px). */
  sticky?: boolean;
}

type DatePresetId = 'all' | 'today' | 'week' | 'month';

function formatDateRangeChipLabel(
  from: string,
  to: string,
  activePreset: DatePresetId | null,
): string {
  const fromLabel =
    from && isValidLocalDateString(from) ? formatShortDateIndonesian(from) : '';
  const toLabel =
    to && isValidLocalDateString(to) ? formatShortDateIndonesian(to) : '';

  if (activePreset === 'today' && fromLabel) {
    return `Hari ini (${fromLabel})`;
  }
  if (activePreset === 'week' && fromLabel && toLabel) {
    return `Minggu ini (${fromLabel} – ${toLabel})`;
  }
  if (activePreset === 'month' && fromLabel && toLabel) {
    return `Bulan ini (${fromLabel} – ${toLabel})`;
  }
  if (fromLabel && toLabel) {
    return fromLabel === toLabel ? fromLabel : `${fromLabel} – ${toLabel}`;
  }
  if (fromLabel) return `Mulai ${fromLabel}`;
  if (toLabel) return `Sampai ${toLabel}`;
  return '';
}

export function LogFilterBar({
  showTagFilter = true,
  sticky = false,
}: LogFilterBarProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const today = getTodayLocalDateString();
  const currentMonthStart = `${getCurrentLocalMonthString(today)}-01`;
  const currentWeekStart = useMemo(() => getCurrentWeekDates(today)[0] ?? today, [today]);

  const searchInputId = useId();
  const fromInputId = useId();
  const toInputId = useId();
  const tagSelectId = useId();

  const urlSearch = parseSearchParam(searchParams.get('search')) ?? '';
  const rawFrom = searchParams.get('from') || '';
  const rawTo = searchParams.get('to') || '';
  const urlFrom = isValidLocalDateString(rawFrom) ? rawFrom : '';
  const urlTo = isValidLocalDateString(rawTo) ? rawTo : '';
  const urlTagId = parseTagIdParam(searchParams.get('tagId')) ?? '';

  // Hanya diambil bila filter tag ditampilkan, agar halaman lain tidak meminta /tags.
  const { data: tagsData } = useTags({ enabled: showTagFilter });
  const tags = Array.isArray(tagsData) ? tagsData : [];

  // State lokal input pencarian untuk debounce 300ms
  const [searchInput, setSearchInput] = useState(urlSearch);

  // Sinkronkan input lokal saat URL berubah dari luar (mis. tombol Back browser atau Reset)
  useEffect(() => {
    setSearchInput((prev) => (prev === urlSearch ? prev : urlSearch));
  }, [urlSearch]);

  // Debounce 300ms ke URL search params (hanya bergantung pada primitive urlSearch, bukan objek searchParams)
  useEffect(() => {
    const normalized = parseSearchParam(searchInput) ?? '';
    if (normalized === urlSearch) return;

    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        const currentInUrl = parseSearchParam(prev.get('search')) ?? '';
        if (normalized === currentInUrl) return prev;

        const next = new URLSearchParams(prev);
        if (normalized) {
          next.set('search', normalized);
        } else {
          next.delete('search');
        }
        next.set('page', '1');
        return next;
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, setSearchParams]);

  const handleFromChange = (newFrom: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (newFrom) {
        next.set('from', newFrom);
        const currentTo = next.get('to');
        if (currentTo && newFrom > currentTo) {
          next.set('to', newFrom);
        }
      } else {
        next.delete('from');
      }
      next.set('page', '1');
      return next;
    });
  };

  const handleToChange = (newTo: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (newTo) {
        next.set('to', newTo);
        const currentFrom = next.get('from');
        if (currentFrom && newTo < currentFrom) {
          next.set('from', newTo);
        }
      } else {
        next.delete('to');
      }
      next.set('page', '1');
      return next;
    });
  };

  const activePreset: DatePresetId | null = useMemo(() => {
    if (!urlFrom && !urlTo) return 'all';
    if (urlFrom === today && urlTo === today) return 'today';
    if (urlFrom === currentWeekStart && urlTo === today) return 'week';
    if (urlFrom === currentMonthStart && urlTo === today) return 'month';
    return null;
  }, [urlFrom, urlTo, today, currentWeekStart, currentMonthStart]);

  const applyDatePreset = (preset: DatePresetId) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (preset === 'all' || preset === activePreset) {
        next.delete('from');
        next.delete('to');
      } else if (preset === 'today') {
        next.set('from', today);
        next.set('to', today);
      } else if (preset === 'week') {
        next.set('from', currentWeekStart);
        next.set('to', today);
      } else if (preset === 'month') {
        next.set('from', currentMonthStart);
        next.set('to', today);
      }
      next.set('page', '1');
      return next;
    });
  };

  const handleTagChange = (tagId: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (tagId) {
        next.set('tagId', tagId);
      } else {
        next.delete('tagId');
      }
      next.set('page', '1');
      return next;
    });
  };

  const clearSearch = () => {
    setSearchInput('');
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('search');
      next.set('page', '1');
      return next;
    });
  };

  const clearDates = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('from');
      next.delete('to');
      next.set('page', '1');
      return next;
    });
  };

  const handleReset = () => {
    setSearchInput('');
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('search');
      next.delete('from');
      next.delete('to');
      next.delete('tagId');
      next.set('page', '1');
      return next;
    });
  };

  const selectedTag = showTagFilter
    ? tags.find((tag) => tag.id === urlTagId)
    : undefined;
  const hasDateFilter = Boolean(urlFrom || urlTo);
  const hasActiveFilters = Boolean(
    urlSearch || hasDateFilter || (showTagFilter && urlTagId),
  );
  const maxFrom = urlTo && urlTo < today ? urlTo : today;
  const dateRangeSummary = formatDateRangeChipLabel(urlFrom, urlTo, activePreset);

  const presets: ReadonlyArray<{ id: DatePresetId; label: string }> = [
    { id: 'all', label: 'Semua' },
    { id: 'today', label: 'Hari ini' },
    { id: 'week', label: 'Minggu ini' },
    { id: 'month', label: 'Bulan ini' },
  ];

  return (
    <div
      role="search"
      aria-label="Filter dan pencarian logbook"
      className={cn(
        'dd-card-elevated space-y-3.5 rounded-bento border border-border-subtle bg-card/95 p-4 backdrop-blur-xs',
        sticky && 'lg:sticky lg:top-4 lg:z-10',
      )}
    >
      {/* Baris 1: Pencarian + Tag */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        {/* Search Input */}
        <div className="relative flex-1">
          <label htmlFor={searchInputId} className="sr-only">
            Cari deskripsi logbook
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            id={searchInputId}
            name="search"
            type="search"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            maxLength={MAX_LOG_SEARCH_LENGTH}
            placeholder="Cari deskripsi logbook..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="min-h-[44px] w-full rounded-pill border border-border-default bg-surface-subtle py-2.5 pl-10 pr-4 text-sm text-primary placeholder:text-muted transition focus:border-accent focus:bg-card focus:outline-hidden focus:ring-2 focus:ring-accent/25"
          />
        </div>

        {/* Pemilih Tag (?tagId=) */}
        {showTagFilter && (
          <div className="flex min-h-[44px] items-center gap-2 rounded-pill border border-border-default bg-surface-subtle px-3.5 transition focus-within:border-accent focus-within:bg-card focus-within:ring-2 focus-within:ring-accent/25">
            <Tag className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <label htmlFor={tagSelectId} className="sr-only">
              Filter tag
            </label>
            <select
              id={tagSelectId}
              name="tagId"
              value={selectedTag ? urlTagId : ''}
              onChange={(e) => handleTagChange(e.target.value)}
              className="w-full cursor-pointer bg-transparent text-xs font-medium text-primary outline-hidden lg:max-w-[11rem]"
            >
              <option value="">Semua tag</option>
              {tags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Baris 2: Preset Tanggal Cepat + Rentang Tanggal dengan Label & Ringkasan Indonesia */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div
          role="group"
          aria-label="Preset rentang tanggal cepat"
          className="flex flex-wrap items-center gap-1.5"
        >
          {presets.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyDatePreset(preset.id)}
                aria-pressed={isActive}
                className={cn(
                  'inline-flex min-h-[40px] cursor-pointer items-center rounded-pill border px-3.5 py-1.5 text-xs font-semibold transition',
                  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                  isActive
                    ? 'border-selected-border bg-selected-bg text-selected-ink shadow-2xs'
                    : 'border-border-default bg-card text-secondary hover:bg-surface-subtle hover:text-primary',
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Input Rentang Tanggal Berlabel Indonesia */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-h-[44px] items-center gap-2 rounded-pill border border-border-default bg-surface-subtle px-3 transition focus-within:border-accent focus-within:bg-card focus-within:ring-2 focus-within:ring-accent/25">
            <Calendar className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <label
              htmlFor={fromInputId}
              className="text-[11px] font-semibold text-muted"
            >
              Dari
            </label>
            <input
              id={fromInputId}
              name="from"
              type="date"
              aria-label="Dari tanggal"
              max={maxFrom}
              value={urlFrom}
              onChange={(e) => handleFromChange(e.target.value)}
              className="bg-transparent text-xs font-medium text-primary outline-hidden tabular-nums"
            />
          </div>

          <span className="text-xs font-medium text-muted" aria-hidden="true">
            s/d
          </span>

          <div className="flex min-h-[44px] items-center gap-2 rounded-pill border border-border-default bg-surface-subtle px-3 transition focus-within:border-accent focus-within:bg-card focus-within:ring-2 focus-within:ring-accent/25">
            <Calendar className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <label
              htmlFor={toInputId}
              className="text-[11px] font-semibold text-muted"
            >
              Sampai
            </label>
            <input
              id={toInputId}
              name="to"
              type="date"
              aria-label="Sampai tanggal"
              min={urlFrom || undefined}
              max={today}
              value={urlTo}
              onChange={(e) => handleToChange(e.target.value)}
              className="bg-transparent text-xs font-medium text-primary outline-hidden tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Ringkasan format tanggal Indonesia (memperjelas format di luar kontrol native browser) */}
      <p className="text-[11px] text-muted">
        {hasDateFilter ? (
          <span>
            Rentang tanggal terpilih:{' '}
            <strong className="font-semibold text-primary">
              {dateRangeSummary}
            </strong>
          </span>
        ) : (
          <span>
            Rentang tanggal: semua periode · pilih preset atau kalender Dari / Sampai
            (format tanggal Indonesia).
          </span>
        )}
      </p>

      {/* Baris 3: Chip Filter Aktif & Hapus Semua Filter */}
      {hasActiveFilters && (
        <div
          aria-label="Filter aktif"
          className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3"
        >
          {urlSearch && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label={`Hapus filter pencarian ${urlSearch}`}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-pill border border-bento-periwinkle-border bg-bento-periwinkle px-3 py-1 text-xs font-semibold text-bento-periwinkle-ink transition hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span>Cari: &ldquo;{urlSearch}&rdquo;</span>
              <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          )}

          {showTagFilter && urlTagId && (
            <button
              type="button"
              onClick={() => handleTagChange('')}
              aria-label={`Hapus filter tag ${selectedTag?.name ?? 'terpilih'}`}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-pill border border-bento-amber-border bg-bento-amber px-3 py-1 text-xs font-semibold text-bento-amber-ink transition hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span>Tag: {selectedTag?.name ?? 'Tidak ditemukan'}</span>
              <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          )}

          {hasDateFilter && dateRangeSummary && (
            <button
              type="button"
              onClick={clearDates}
              aria-label={`Hapus filter tanggal ${dateRangeSummary}`}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-pill border border-bento-sky-border bg-bento-sky px-3 py-1 text-xs font-semibold text-bento-sky-ink transition hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span>Tanggal: {dateRangeSummary}</span>
              <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-pill border border-danger-border bg-danger-bg px-3 py-1 text-xs font-semibold text-danger-ink transition hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hapus semua filter</span>
          </button>
        </div>
      )}
    </div>
  );
}
