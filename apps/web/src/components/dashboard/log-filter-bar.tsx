import { Calendar, Search, Tag, X } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTags } from '../../api/tags.js';
import { cn } from '../../lib/cn.js';
import {
  getCurrentLocalMonthString,
  getTodayLocalDateString,
} from '../../lib/date.js';

interface LogFilterBarProps {
  /**
   * Tampilkan pemilih tag (?tagId=). Dimatikan di halaman koleksi tag
   * (/tags/:id) karena tag-nya sudah ditentukan oleh rute.
   */
  showTagFilter?: boolean;
}

export function LogFilterBar({ showTagFilter = true }: LogFilterBarProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const today = getTodayLocalDateString();
  const currentMonthStart = `${getCurrentLocalMonthString(today)}-01`;

  const searchInputId = useId();
  const fromInputId = useId();
  const toInputId = useId();
  const tagSelectId = useId();

  const urlSearch = searchParams.get('search') || '';
  const urlFrom = searchParams.get('from') || '';
  const urlTo = searchParams.get('to') || '';
  const urlTagId = searchParams.get('tagId') || '';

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
    const trimmed = searchInput.trim();
    if (trimmed === urlSearch) return;

    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        const currentInUrl = prev.get('search') || '';
        if (trimmed === currentInUrl) return prev;

        const next = new URLSearchParams(prev);
        if (trimmed) {
          next.set('search', trimmed);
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

  const isCurrentMonthActive =
    urlFrom === currentMonthStart && urlTo === today;

  const handleToggleCurrentMonth = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (isCurrentMonthActive) {
        next.delete('from');
        next.delete('to');
      } else {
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

  const hasActiveFilters = Boolean(
    urlSearch || urlFrom || urlTo || (showTagFilter && urlTagId),
  );
  const maxFrom = urlTo && urlTo < today ? urlTo : today;

  return (
    <div
      role="search"
      aria-label="Filter dan pencarian logbook"
      className="dd-card-elevated rounded-bento border border-border-subtle bg-card p-4"
    >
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
              value={tags.some((tag) => tag.id === urlTagId) ? urlTagId : ''}
              onChange={(e) => handleTagChange(e.target.value)}
              className="max-w-[10rem] cursor-pointer bg-transparent text-xs font-medium text-primary outline-hidden"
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

        {/* Date Range & Quick Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-h-[44px] items-center gap-2 rounded-pill border border-border-default bg-surface-subtle px-3.5 transition focus-within:border-accent focus-within:bg-card focus-within:ring-2 focus-within:ring-accent/25">
            <Calendar className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <label htmlFor={fromInputId} className="sr-only">
              Dari tanggal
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

          <div className="flex min-h-[44px] items-center gap-2 rounded-pill border border-border-default bg-surface-subtle px-3.5 transition focus-within:border-accent focus-within:bg-card focus-within:ring-2 focus-within:ring-accent/25">
            <Calendar className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <label htmlFor={toInputId} className="sr-only">
              Sampai tanggal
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

          <button
            type="button"
            onClick={handleToggleCurrentMonth}
            aria-pressed={isCurrentMonthActive}
            className={cn(
              'inline-flex min-h-[44px] cursor-pointer items-center rounded-pill border px-3.5 py-2 text-xs font-semibold transition',
              'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card',
              isCurrentMonthActive
                ? 'border-selected-border bg-selected-bg text-selected-ink shadow-2xs'
                : 'border-border-default bg-card text-secondary hover:bg-surface-subtle hover:text-primary',
            )}
          >
            Bulan Ini
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-pill border border-danger-solid/30 bg-danger-bg px-3.5 py-2 text-xs font-semibold text-danger-ink transition hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
