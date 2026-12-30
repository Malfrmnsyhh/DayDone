import { Loader2 } from 'lucide-react';

export function LoadingScreen({
  message = 'Memuat sesi DayDone...',
}: {
  message?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas p-4 text-primary">
      <div className="flex flex-col items-center space-y-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-ds-md border border-logo-border bg-logo-bg font-display text-xl font-bold tracking-tight text-logo-ink shadow-sm">
          DD
        </div>
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 text-muted"
        >
          <Loader2
            className="h-5 w-5 animate-spin text-accent"
            aria-hidden="true"
          />
          <span className="text-sm font-medium">{message}</span>
        </div>
      </div>
    </div>
  );
}
