import { Loader2 } from 'lucide-react';
import { BrandMark } from './ui/brand-mark.js';

export function LoadingScreen({
  message = 'Memuat sesi DayDone...',
}: {
  message?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas p-4 text-primary">
      <div className="flex flex-col items-center space-y-4">
        <BrandMark size="xl" decorative={false} label="Logo DayDone" />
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
