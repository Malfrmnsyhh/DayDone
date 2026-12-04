import type { Attachment } from '@daydone/shared';
import { ChevronLeft, ChevronRight, ImageOff, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../lib/cn.js';

export interface PhotoLightboxProps {
  attachments: Attachment[];
  currentIndex: number;
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (newIndex: number) => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function PhotoLightbox({
  attachments,
  currentIndex,
  isOpen,
  onClose,
  onNavigate,
}: PhotoLightboxProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const validAttachments = useMemo(
    () => attachments.filter((a) => Boolean(a.url)),
    [attachments],
  );
  const total = validAttachments.length;
  const safeIndex =
    total > 0 ? Math.min(Math.max(0, currentIndex), total - 1) : 0;
  const current = validAttachments[safeIndex];

  // Lifecycle buka/tutup: kunci scroll, fokus awal ke tombol Tutup, dan kembalikan fokus saat ditutup
  useEffect(() => {
    if (!isOpen || total === 0) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = originalOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen, total]);

  // Keyboard navigation (Escape, ArrowLeft, ArrowRight) + Focus Trap (Tab / Shift+Tab)
  useEffect(() => {
    if (!isOpen || total === 0) return;

    const handleWindowKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key === 'ArrowLeft' && total > 1) {
        e.preventDefault();
        onNavigate((safeIndex - 1 + total) % total);
        return;
      }

      if (e.key === 'ArrowRight' && total > 1) {
        e.preventDefault();
        onNavigate((safeIndex + 1) % total);
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusables = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            document.activeElement === modalRef.current
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleWindowKeyDown);
    return () => window.removeEventListener('keydown', handleWindowKeyDown);
  }, [isOpen, safeIndex, total, onClose, onNavigate]);

  if (!isOpen || !current || total === 0) {
    return null;
  }

  const handlePrev = () => {
    if (total <= 1) return;
    onNavigate((safeIndex - 1 + total) % total);
  };

  const handleNext = () => {
    if (total <= 1) return;
    onNavigate((safeIndex + 1) % total);
  };

  const currentUrl = current.url || '';
  const isCurrentImgFailed = Boolean(currentUrl && failedUrl === currentUrl);

  return (
    <div
      ref={modalRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Penampil foto layar penuh"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#0B0F19]/95 p-4 text-white backdrop-blur-md select-none overscroll-contain focus:outline-hidden sm:p-6"
    >
      {/* Top Bar Lightbox (Sesuai Frame 06B FigCraft) */}
      <div className="flex w-full max-w-6xl items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex shrink-0 items-center rounded-pill bg-white/12 px-3.5 py-1.5 text-xs font-semibold text-white tabular-nums">
            Foto {safeIndex + 1} dari {total}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-white">
              {current.fileName}
            </p>
            <p className="hidden truncate text-[11px] text-white/65 sm:block">
              Google Drive/DayDone · EXIF GPS dihapus · Esc / ← / → untuk navigasi
            </p>
          </div>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Tutup penampil foto"
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-pill border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Tutup (Esc)</span>
        </button>
      </div>

      {/* Konten Gambar Tengah */}
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
        className="relative my-4 flex w-full max-w-6xl flex-1 items-center justify-center overflow-hidden px-2 sm:px-14"
      >
        {total > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Foto sebelumnya"
            className="absolute left-1 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-pill border border-white/15 bg-black/55 text-white backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent sm:left-3 sm:h-12 sm:w-12"
          >
            <ChevronLeft className="h-6 w-6" aria-hidden="true" />
          </button>
        )}

        {isCurrentImgFailed ? (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col items-center justify-center rounded-bento border border-white/15 bg-white/5 px-8 py-12 text-center text-white/80"
          >
            <ImageOff className="mb-3 h-10 w-10 text-white/60" aria-hidden="true" />
            <p className="font-display text-sm font-semibold">
              Gambar tidak dapat dimuat
            </p>
            <p className="mt-1 text-xs text-white/60">
              Signed URL mungkin telah kedaluwarsa. Tutup lalu muat ulang halaman.
            </p>
          </div>
        ) : (
          <img
            key={current.id}
            src={currentUrl}
            alt={current.fileName}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            onError={() => setFailedUrl(currentUrl)}
            className="max-h-[68vh] max-w-[90vw] cursor-default rounded-ds-md object-contain shadow-2xl sm:max-w-[80vw]"
          />
        )}

        {total > 1 && (
          <button
            type="button"
            onClick={handleNext}
            aria-label="Foto berikutnya"
            className="absolute right-1 z-10 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-pill border border-white/15 bg-black/55 text-white backdrop-blur-md transition hover:bg-white/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent sm:right-3 sm:h-12 sm:w-12"
          >
            <ChevronRight className="h-6 w-6" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Footer Lightbox: Thumbnail Strip (Frame 06B) */}
      <div className="flex w-full max-w-4xl flex-col items-center gap-2">
        {total > 1 ? (
          <div
            aria-label="Pilih foto dokumentasi"
            className="flex max-w-full items-center gap-2 overflow-x-auto px-2 py-1"
          >
            {validAttachments.map((att, index) => {
              const isSelected = index === safeIndex;
              return (
                <button
                  key={att.id}
                  type="button"
                  onClick={() => onNavigate(index)}
                  aria-label={`Pilih foto ${index + 1}: ${att.fileName}`}
                  aria-current={isSelected ? 'true' : undefined}
                  className={cn(
                    'relative h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded-ds-xs border-2 transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent sm:h-14 sm:w-20',
                    isSelected
                      ? 'scale-105 border-bento-periwinkle ring-2 ring-bento-periwinkle/50'
                      : 'border-white/20 opacity-65 hover:border-white/50 hover:opacity-100',
                  )}
                >
                  <img
                    src={att.url || ''}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        ) : (
          <p className="truncate px-4 text-xs text-white/65">
            {current.fileName}
          </p>
        )}
      </div>
    </div>
  );
}
