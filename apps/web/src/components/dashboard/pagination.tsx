import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { buildPaginationItems } from '../../lib/log-list-params.js';
import { Button } from '../ui/button.js';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems?: number;
  onPageChange: (newPage: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  onPageChange,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const safeCurrent = Math.min(Math.max(1, currentPage), totalPages);
  const pageItems = buildPaginationItems(safeCurrent, totalPages);

  return (
    <nav
      aria-label="Paginasi daftar logbook"
      className="flex flex-col gap-3 border-t border-border-subtle px-1 pt-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-xs text-muted tabular-nums">
        Halaman{' '}
        <span className="font-semibold text-primary">{safeCurrent}</span> dari{' '}
        <span className="font-semibold text-primary">{totalPages}</span>
        {typeof totalItems === 'number' && (
          <span className="hidden sm:inline"> ({totalItems} total logbook)</span>
        )}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          disabled={safeCurrent <= 1}
          onClick={() => onPageChange(safeCurrent - 1)}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Sebelumnya</span>
        </Button>

        <ol className="flex flex-wrap items-center gap-1">
          {pageItems.map((item, idx) => {
            if (item === 'ellipsis') {
              return (
                <li key={`ellipsis-${idx}`} aria-hidden="true">
                  <span className="inline-flex h-11 min-w-[32px] items-center justify-center px-1 text-xs font-semibold text-muted select-none">
                    …
                  </span>
                </li>
              );
            }

            const isCurrent = item === safeCurrent;
            return (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => {
                    if (!isCurrent) onPageChange(item);
                  }}
                  aria-current={isCurrent ? 'page' : undefined}
                  aria-label={`Halaman ${item}`}
                  className={cn(
                    'inline-flex h-11 min-w-[44px] cursor-pointer items-center justify-center rounded-pill border px-3 text-xs font-semibold tabular-nums transition',
                    'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
                    isCurrent
                      ? 'border-selected-border bg-selected-bg text-selected-ink shadow-2xs'
                      : 'border-border-default bg-card text-secondary hover:bg-surface-subtle hover:text-primary',
                  )}
                >
                  {item}
                </button>
              </li>
            );
          })}
        </ol>

        <Button
          variant="secondary"
          size="sm"
          disabled={safeCurrent >= totalPages}
          onClick={() => onPageChange(safeCurrent + 1)}
          aria-label="Halaman berikutnya"
        >
          <span className="hidden sm:inline">Berikutnya</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
