import type { TagColor } from '@daydone/shared';
import { ArrowLeft, Plus } from 'lucide-react';
import { useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useLogsList } from '../api/logs.js';
import { useTags } from '../api/tags.js';
import { ErrorState } from '../components/common/error-state.js';
import { ListSkeleton } from '../components/common/loading-skeleton.js';
import { NotFoundState } from '../components/common/not-found-state.js';
import { EmptyState } from '../components/dashboard/empty-state.js';
import { LogCard } from '../components/dashboard/log-card.js';
import { LogFilterBar } from '../components/dashboard/log-filter-bar.js';
import { Pagination } from '../components/dashboard/pagination.js';
import { TAG_COLOR_CLASSES } from '../components/tags/tag-badge.js';
import { buttonVariants } from '../components/ui/button.js';
import { cn } from '../lib/cn.js';

export function TagDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const search = searchParams.get('search') || undefined;
  const from = searchParams.get('from') || undefined;
  const to = searchParams.get('to') || undefined;

  const { data: tagsData, isLoading: isTagsLoading, isError: isTagsError, refetch: refetchTags } =
    useTags();
  const tag = Array.isArray(tagsData) ? tagsData.find((t) => t.id === id) : undefined;

  // Daftar logbook hanya diminta setelah tag terbukti milik user (ada di daftar).
  const { data, isLoading, isError, refetch } = useLogsList(
    {
      page,
      limit: 10,
      search,
      from,
      to,
      tagId: tag?.id,
    },
    { enabled: Boolean(tag) },
  );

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

  const handleResetFilter = useCallback(() => {
    setSearchParams(new URLSearchParams({ page: '1' }));
  }, [setSearchParams]);

  if (isTagsLoading) return <ListSkeleton count={2} />;

  if (isTagsError) {
    return (
      <ErrorState
        title="Gagal Memuat Tag"
        message="Tidak dapat mengambil data tag dari server."
        onRetry={() => refetchTags()}
      />
    );
  }

  if (!tag) {
    return (
      <NotFoundState
        title="Tag Tidak Ditemukan"
        message="Tag yang Anda cari tidak ada atau mungkin sudah dihapus."
        backTo="/tags"
        backText="Kembali ke Tag & Kategori"
      />
    );
  }

  const logs = data?.data ?? [];
  const meta = data?.meta;
  const hasFilters = Boolean(search || from || to);
  const total = meta?.total ?? tag.logCount;

  return (
    <div className="space-y-6">
      <Link
        to="/tags"
        className="inline-flex items-center gap-1.5 rounded-pill text-xs font-semibold text-muted transition hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Kembali ke Tag &amp; Kategori</span>
      </Link>

      {/* Header koleksi berwarna pastel/tinted sesuai warna tag */}
      <header
        className={cn(
          'dd-card-elevated flex flex-col gap-4 rounded-bento p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7',
          TAG_COLOR_CLASSES[tag.color as TagColor],
        )}
      >
        <div className="min-w-0 space-y-2">
          <h1 className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
            {tag.name}
          </h1>
          <p className="text-sm font-semibold tabular-nums">{total} catatan</p>
          {tag.keywords.length > 0 && (
            <ul aria-label="Kata kunci tag" className="flex flex-wrap gap-1.5">
              {tag.keywords.map((keyword) => (
                <li
                  key={keyword}
                  className="rounded-pill border border-border-subtle/50 bg-pill-glass px-2.5 py-0.5 text-[11px] font-semibold text-primary"
                >
                  {keyword}
                </li>
              ))}
            </ul>
          )}
        </div>

        <Link
          to={`/logs/new?tagId=${tag.id}`}
          className={buttonVariants({ variant: 'dark', size: 'md', className: 'self-start sm:self-auto' })}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tulis Logbook</span>
        </Link>
      </header>

      <section aria-labelledby="tag-logs-heading" className="space-y-4">
        <h2 id="tag-logs-heading" className="sr-only">
          Daftar logbook bertag {tag.name}
        </h2>

        <LogFilterBar showTagFilter={false} />

        {isLoading && <ListSkeleton count={3} />}

        {isError && (
          <ErrorState
            title="Gagal Memuat Logbook"
            message="Tidak dapat mengambil daftar logbook untuk tag ini."
            onRetry={() => refetch()}
          />
        )}

        {!isLoading && !isError && logs.length === 0 && (
          <EmptyState isFiltered={hasFilters} onResetFilter={handleResetFilter} />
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
      </section>
    </div>
  );
}
