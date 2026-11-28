import { AlertTriangle } from 'lucide-react';
import { useEffect } from 'react';
import { cn } from '../../lib/cn.js';
import { Button } from '../ui/button.js';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning';
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText = 'Konfirmasi',
  cancelText = 'Batal',
  variant = 'danger',
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        onCancel();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  const isDanger = variant === 'danger';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-primary/50 backdrop-blur-xs transition-opacity"
        onClick={() => !isLoading && onCancel()}
      />

      {/* Dialog box */}
      <div
        className={cn(
          'relative z-10 w-full max-w-md rounded-hero border bg-card p-6 sm:p-7 shadow-xl',
          isDanger ? 'border-danger-solid/40' : 'border-warning-solid/40',
        )}
      >
        <div className="flex items-start gap-4">
          <div
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-ds-md',
              isDanger
                ? 'bg-danger-bg text-danger-ink'
                : 'bg-warning-bg text-warning-ink',
            )}
          >
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <h3
              id="confirm-dialog-title"
              className="font-display text-lg font-bold text-primary leading-snug"
            >
              {title}
            </h3>
            <p className="mt-1.5 text-sm text-secondary leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            disabled={isLoading}
            onClick={onCancel}
          >
            {cancelText}
          </Button>
          <Button
            variant={isDanger ? 'danger' : 'warning'}
            size="sm"
            disabled={isLoading}
            onClick={onConfirm}
          >
            {isLoading ? 'Memproses...' : confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}
