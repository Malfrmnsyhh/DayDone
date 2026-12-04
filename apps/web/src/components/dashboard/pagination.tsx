import { ChevronLeft, ChevronRight } from 'lucide-react';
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

  return (
    <nav
      aria-label="Paginasi daftar logbook"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-1 pt-4"
    >
      <p className="text-xs text-muted tabular-nums">
        Halaman{' '}
        <span className="font-semibold text-primary">{currentPage}</span> dari{' '}
        <span className="font-semibold text-primary">{totalPages}</span>
        {typeof totalItems === 'number' && (
          <span className="hidden sm:inline"> ({totalItems} total logbook)</span>
        )}
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Sebelumnya</span>
        </Button>

        <Button
          variant="secondary"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          <span>Berikutnya</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
