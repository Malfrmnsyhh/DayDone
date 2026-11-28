import { AlertCircle, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { Button } from '../ui/button.js';
import { Card } from '../ui/card.js';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Terjadi Kesalahan',
  message = 'Gagal memuat data. Periksa koneksi internet Anda atau pastikan server API sedang aktif.',
  onRetry,
  className = '',
}: ErrorStateProps) {
  return (
    <Card
      role="alert"
      variant="danger"
      radius="bento"
      className={cn('p-6 sm:p-8 text-center', className)}
    >
      <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-full bg-pill-glass text-danger-ink">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-display text-base font-bold text-danger-ink">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-danger-ink/90 leading-relaxed">
        {message}
      </p>
      {onRetry && (
        <div className="mt-5">
          <Button variant="danger" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Coba Lagi</span>
          </Button>
        </div>
      )}
    </Card>
  );
}
