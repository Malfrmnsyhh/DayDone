import { Plus } from 'lucide-react';
import { useCallback, useEffect, useId } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLogsList } from '../api/logs.js';
import { ErrorState } from '../components/common/error-state.js';
import { ListSkeleton } from '../components/common/loading-skeleton.js';
import { EmptyState } from '../components/dashboard/empty-state.js';
import { LogCard } from '../components/dashboard/log-card.js';
import { LogFilterBar } from '../components/dashboard/log-filter-bar.js';
import { Pagination } from '../components/dashboard/pagination.js';
import { DriveBanner } from '../components/drive/drive-banner.js';
import { Badge } from '../components/ui/badge.js';
import { buttonVariants } from '../components/ui/button.js';
import {
  formatResultRange,
  normalizeDateRangeParams,
  PAGE_SIZE_OPTIONS,
  parseLimitParam,
  parsePageParam,
  parseSearchParam,
  parseTagIdParam,
  type PageSize,
} from '../lib/log-list-params.js';

export function LogsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const limitSelectId = useId();

  const rawSearch = searchParams.get('search');
  const rawTagId = searchParams.get('tagId');

  const page = parsePageParam(searchParams.get('page'));
  const limit = parseLimitParam(searchParams.get('limit'));
  const search = parseSearchParam(rawSearch);
  const { from, to } = normalizeDateRangeParams(
    searchParams.get('from'),
    searchParams.get('to'),
  );
  const tagId = parseTagIdParam(rawTagId);

  // Bersihkan parameter URL yang tidak valid (tagId bukan UUID / search > 100 karakter)
  // dengan replace: true agar tidak menambah entri riwayat Back/Forward.
  useEffect(() => {
    const hasInvalidTagId = rawTagId !== null && tagId === undefined;
    const hasOverlongSearch =
      rawSearch !== null && rawSearch.trim().length > 0 && rawSearch.trim() !== search;

    if (!hasInvalidTagId && !hasOverlongSearch) return;

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (hasInvalidTagId) {
          next.delete('tagId');
        }
        if (hasOverlongSearch) {
          if (search) {
            next.set('search', search);
          } else {
            next.delete('search');
          }
        }
        return next;
      },
      { replace: true },
    );
  }, [rawTagId, tagId, rawSearch, search, setSearchParams]);

  const { data, isLoading, isError, refetch } = useLogsList({
    page,
    limit,
    search,
    from,
    to,
    tagId,
  });

  const logs = data?.data ?? [];
  const meta = data?.meta;

  // Bila halaman di URL melebihi total halaman yang tersedia, arahkan otomatis ke halaman terakhir yang valid
  useEffect(() => {
    if (!meta || meta.totalPages <= 0) return;
    if (page > meta.totalPages) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('page', String(meta.totalPages));
          return next;
        },
        { replace: true },
      );
    }
  }, [meta, page, setSearchParams]);

  const handlePageChange = useCallback(
    (newPage: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('page', String(newPage));
        return next;
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setSearchParams],
  );

  const handleLimitChange = useCallback(
    (nextLimit: PageSize) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('limit', String(nextLimit));
        next.set('page', '1');
        return next;
      });
    },
    [setSearchParams],
  );

  const handleResetFilter = useCallback(() => {
    setSearchParams((prev) => {
      const next = new URLSearchParams();
      const currentLimit = prev.get('limit');
      if (currentLimit) next.set('limit', currentLimit);
      next.set('page', '1');
      return next;
    });
  }, [setSearchParams]);

  const hasFilters = Boolean(search || from || to || tagId);
  const effectivePage = meta?.page ?? page;
  const totalCount = meta?.total ?? logs.length;
  const resultRangeLabel = formatResultRange(
    effectivePage,
    limit,
    totalCount,
    logs.length,
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex flex-wrap items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
            <span>Logbook</span>
            {meta && typeof meta.total === 'number' && (
              <Badge variant="periwinkle" className="tabular-nums">
                {meta.total} Catatan
              </Badge>
            )}
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Cari, filter, dan telusuri seluruh catatan kegiatan magang Anda.
          </p>
        </div>

        <Link
          to="/logs/new"
          className={buttonVariants({
            variant: 'dark',
            size: 'md',
            className: 'self-start sm:self-auto',
          })}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Catat Logbook</span>
        </Link>
      </header>

      <DriveBanner />

      <LogFilterBar sticky />

      {/* Bar Konteks Hasil + Pemilih Jumlah per Halaman (10 / 25 / 50) */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p
          role="status"
          aria-live="polite"
          className="text-xs font-medium text-muted tabular-nums"
        >
          {isLoading
            ? 'Memuat daftar logbook...'
            : `${resultRangeLabel}${hasFilters ? ' (terfilter)' : ''}`}
        </p>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <label
            htmlFor={limitSelectId}
            className="text-xs font-medium text-muted"
          >
            Tampilkan
          </label>
          <select
            id={limitSelectId}
            name="limit"
            aria-label="Jumlah catatan per halaman"
            value={limit}
            onChange={(e) =>
              handleLimitChange(parseLimitParam(e.target.value))
            }
            className="min-h-[40px] cursor-pointer rounded-pill border border-border-default bg-card px-3.5 py-1.5 text-xs font-semibold text-primary tabular-nums transition hover:bg-surface-subtle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
          >
            {PAGE_SIZE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option} per halaman
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Konten Daftar */}
      {isLoading && <ListSkeleton count={4} label="Memuat daftar logbook..." />}

      {isError && (
        <ErrorState
          title="Gagal Memuat Logbook"
          message="Tidak dapat mengambil daftar logbook dari server. Pastikan API backend aktif."
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && logs.length === 0 && (
        <EmptyState
          isFiltered={hasFilters}
          onResetFilter={handleResetFilter}
        />
      )}

      {!isLoading && !isError && logs.length > 0 && (
        <div className="space-y-4">
          <div className="space-y-3">
            {logs.map((log, index) => (
              <LogCard key={log.id} log={log} accentIndex={index} />
            ))}
          </div>

          {meta && (
            <Pagination
              currentPage={meta.page}
              totalPages={meta.totalPages}
              totalItems={meta.total}
              onPageChange={handlePageChange}
            />
          )}
        </div>
      )}
    </div>
  );
}
