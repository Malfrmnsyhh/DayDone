import { Tags } from 'lucide-react';

export function TagsSkeleton() {
  return (
    <div
      data-testid="tags-skeleton"
      aria-hidden="true"
      className="grid animate-pulse grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-44 rounded-bento border border-border-subtle bg-surface-subtle"
        />
      ))}
    </div>
  );
}

export function TagsEmptyState() {
  return (
    <div className="rounded-bento border border-dashed border-border-default bg-card p-8 text-center sm:p-12">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-ds-md bg-bento-periwinkle/45 text-primary">
        <Tags className="h-7 w-7" aria-hidden="true" />
      </div>
      <h2 className="font-display text-lg font-bold text-primary">Belum Ada Tag</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
        Buat tag pertama, misalnya &quot;Fix Bug&quot; atau &quot;Meeting&quot;,
        lalu tambahkan kata kunci agar catatan baru diberi tag otomatis.
      </p>
    </div>
  );
}
