import { AlertTriangle } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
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

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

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
  const titleId = useId();
  const descriptionId = useId();
  const dialogBoxRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Pindahkan fokus ke tombol aman (Batal) saat modal dibuka dan kembalikan fokus saat ditutup
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    cancelButtonRef.current?.focus();

    return () => {
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  // Tangani Escape dan focus trap Tab / Shift+Tab
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        onCancel();
        return;
      }

      if (e.key === 'Tab' && dialogBoxRef.current) {
        const focusables = Array.from(
          dialogBoxRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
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
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overscroll-contain"
    >
      {/* Backdrop gelap konsisten di Light maupun Dark mode */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={() => !isLoading && onCancel()}
      />

      {/* Dialog box */}
      <div
        ref={dialogBoxRef}
        className={cn(
          'dd-overlay-elevated relative z-10 w-full max-w-md rounded-hero border bg-card p-6 sm:p-7',
          isDanger ? 'border-danger-border' : 'border-warning-border',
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
              id={titleId}
              className="font-display text-lg font-bold leading-snug text-primary"
            >
              {title}
            </h3>
            <p
              id={descriptionId}
              className="mt-1.5 text-sm leading-relaxed text-secondary"
            >
              {message}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            ref={cancelButtonRef}
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-pill border border-border-default bg-card px-4 py-2 text-xs font-semibold text-primary shadow-2xs transition hover:bg-surface-subtle focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-50"
          >
            {cancelText}
          </button>
          <Button
            variant={isDanger ? 'danger' : 'warning'}
            size="sm"
            disabled={isLoading}
            onClick={() => {
              if (!isLoading) onConfirm();
            }}
          >
            {isLoading ? 'Memproses...' : confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}
