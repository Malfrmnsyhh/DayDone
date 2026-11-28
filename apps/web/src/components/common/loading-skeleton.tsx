export function CardSkeleton() {
  return (
    <div className="animate-pulse rounded-bento border border-border-subtle bg-card p-5 shadow-2xs">
      <div className="mb-3 flex items-center justify-between">
        <div className="h-4 w-32 rounded-ds-xs bg-border-subtle" />
        <div className="h-6 w-20 rounded-pill bg-surface-subtle" />
      </div>
      <div className="space-y-2.5">
        <div className="h-3.5 w-full rounded-ds-xs bg-surface-subtle" />
        <div className="h-3.5 w-4/5 rounded-ds-xs bg-surface-subtle" />
      </div>
    </div>
  );
}

export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="animate-pulse space-y-6 rounded-bento border border-border-subtle bg-card p-6 sm:p-8 shadow-2xs">
      <div className="flex items-center justify-between border-b border-border-subtle pb-4">
        <div className="h-6 w-48 rounded-ds-xs bg-border-subtle" />
        <div className="flex gap-2">
          <div className="h-10 w-20 rounded-pill bg-surface-subtle" />
          <div className="h-10 w-20 rounded-pill bg-surface-subtle" />
        </div>
      </div>
      <div className="space-y-3">
        <div className="h-4 w-full rounded-ds-xs bg-surface-subtle" />
        <div className="h-4 w-full rounded-ds-xs bg-surface-subtle" />
        <div className="h-4 w-3/4 rounded-ds-xs bg-surface-subtle" />
      </div>
    </div>
  );
}
