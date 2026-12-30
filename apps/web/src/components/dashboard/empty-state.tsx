import { BookOpen, Plus, RotateCcw, SearchX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../ui/badge.js';
import { Button, buttonVariants } from '../ui/button.js';

interface EmptyStateProps {
  isFiltered?: boolean;
  onResetFilter?: () => void;
}

export function EmptyState({
  isFiltered = false,
  onResetFilter,
}: EmptyStateProps) {
  if (isFiltered) {
    return (
      <div className="dd-card-elevated rounded-bento border border-dashed border-border-default bg-card p-8 text-center sm:p-12">
        <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-ds-md border border-border-subtle bg-surface-subtle text-muted">
          <SearchX className="h-7 w-7" aria-hidden="true" />
        </div>
        <Badge variant="periwinkle" className="mb-2.5">
          Filter / Pencarian Kosong
        </Badge>
        <h3 className="font-display text-lg font-bold text-primary">
          Tidak Ada Logbook yang Cocok
        </h3>
        <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
          Coba periksa kembali kata kunci pencarian atau sesuaikan rentang tanggal filter
          Anda.
        </p>
        {onResetFilter && (
          <div className="mt-5">
            <Button variant="secondary" size="sm" onClick={onResetFilter}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Seluruh Filter</span>
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="dd-card-elevated rounded-bento border border-dashed border-border-default bg-card p-8 text-center sm:p-12">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-ds-md border border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink">
        <BookOpen className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="font-display text-lg font-bold text-primary">
        Belum Ada Logbook
      </h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
        Anda belum memiliki catatan logbook. Mulai catat aktivitas dan tugas magang harian
        Anda sekarang.
      </p>
      <div className="mt-6">
        <Link
          to="/logs/new"
          className={buttonVariants({ variant: 'dark', size: 'md' })}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tulis Logbook Pertama</span>
        </Link>
      </div>
    </div>
  );
}
