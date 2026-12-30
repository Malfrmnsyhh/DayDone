export function CardSkeleton({
  label = 'Memuat ringkasan...',
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="dd-card-elevated animate-pulse rounded-bento border border-border-subtle bg-card p-5"
    >
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="mb-3 flex items-center justify-between">
        <div className="h-4 w-32 rounded-ds-xs bg-border-subtle" />
        <div className="h-6 w-20 rounded-pill bg-surface-subtle" />
      </div>
      <div aria-hidden="true" className="space-y-2.5">
        <div className="h-3.5 w-full rounded-ds-xs bg-surface-subtle" />
        <div className="h-3.5 w-4/5 rounded-ds-xs bg-surface-subtle" />
      </div>
    </div>
  );
}

export function ListSkeleton({
  count = 3,
  label = 'Memuat daftar logbook...',
}: {
  count?: number;
  label?: string;
}) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="space-y-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="dd-card-elevated animate-pulse rounded-bento border border-border-subtle bg-card p-5"
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="h-4 w-32 rounded-ds-xs bg-border-subtle" />
            <div className="h-6 w-20 rounded-pill bg-surface-subtle" />
          </div>
          <div className="space-y-2.5">
            <div className="h-3.5 w-full rounded-ds-xs bg-surface-subtle" />
            <div className="h-3.5 w-4/5 rounded-ds-xs bg-surface-subtle" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DetailSkeleton({
  label = 'Memuat detail logbook...',
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="dd-card-elevated animate-pulse space-y-6 rounded-bento border border-border-subtle bg-card p-6 sm:p-8"
    >
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className="flex items-center justify-between border-b border-border-subtle pb-4"
      >
        <div className="h-6 w-48 rounded-ds-xs bg-border-subtle" />
        <div className="flex gap-2">
          <div className="h-10 w-20 rounded-pill bg-surface-subtle" />
          <div className="h-10 w-20 rounded-pill bg-surface-subtle" />
        </div>
      </div>
      <div aria-hidden="true" className="space-y-3">
        <div className="h-4 w-full rounded-ds-xs bg-surface-subtle" />
        <div className="h-4 w-full rounded-ds-xs bg-surface-subtle" />
        <div className="h-4 w-3/4 rounded-ds-xs bg-surface-subtle" />
      </div>
    </div>
  );
}
