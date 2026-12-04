import { MAX_ATTACHMENTS, type Attachment } from '@daydone/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Expand, ImageOff, Loader2, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDeleteAttachment } from '../../api/attachments.js';
import { cn } from '../../lib/cn.js';
import { ConfirmModal } from '../common/confirm-modal.js';
import { Badge } from '../ui/badge.js';
import { PhotoLightbox } from './photo-lightbox.js';

export interface PhotoGalleryProps {
  attachments: Attachment[];
  logId: string;
  className?: string;
}

export function PhotoGallery({
  attachments,
  logId,
  className = '',
}: PhotoGalleryProps) {
  const queryClient = useQueryClient();
  const deleteMutation = useDeleteAttachment(logId);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const [deletingAttachment, setDeletingAttachment] = useState<Attachment | null>(
    null,
  );

  // Lacak ID lampiran yang sudah pernah mencoba refetch maksimal 1x saat onError (anti infinite refetch loop)
  const refetchedIdsRef = useRef<Set<string>>(new Set());
  const isMountedRef = useRef(true);

  // Set ID gambar yang tetap gagal dimuat setelah 1x refetch untuk menampilkan fallback UI
  const [failedImageIds, setFailedImageIds] = useState<Set<string>>(
    () => new Set(),
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Reset pelacakan saat berpindah ke logbook berbeda
  useEffect(() => {
    refetchedIdsRef.current.clear();
    setFailedImageIds(new Set());
  }, [logId]);

  const handleCloseLightbox = useCallback(() => {
    setLightboxOpen(false);
  }, []);

  const handleNavigateLightbox = useCallback((newIdx: number) => {
    setSelectedPhotoIndex(newIdx);
  }, []);

  if (!attachments || attachments.length === 0) {
    return null;
  }

  const handleImageError = (attachmentId: string) => {
    if (!refetchedIdsRef.current.has(attachmentId)) {
      refetchedIdsRef.current.add(attachmentId);
      // Refetch detail query maksimal 1x untuk memperbarui signed URL yang kedaluwarsa (5 menit)
      queryClient.invalidateQueries({ queryKey: ['logs', 'detail', logId] });
    } else {
      setFailedImageIds((prev) => {
        if (prev.has(attachmentId)) return prev;
        const next = new Set(prev);
        next.add(attachmentId);
        return next;
      });
    }
  };

  const handleImageLoad = (attachmentId: string) => {
    setFailedImageIds((prev) => {
      if (!prev.has(attachmentId)) return prev;
      const next = new Set(prev);
      next.delete(attachmentId);
      return next;
    });
  };

  const handleOpenLightbox = (index: number) => {
    setSelectedPhotoIndex(index);
    setLightboxOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingAttachment || deleteMutation.isPending) return;
    try {
      await deleteMutation.mutateAsync(deletingAttachment.id);
    } finally {
      if (isMountedRef.current) {
        setDeletingAttachment(null);
      }
    }
  };

  return (
    <div className={cn('space-y-3.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-sm font-bold text-primary">
            Foto Dokumentasi ({attachments.length}/{MAX_ATTACHMENTS})
          </h3>
          <Badge variant="periwinkle" className="px-2.5 py-0.5 text-[11px]">
            Lightbox
          </Badge>
        </div>
        <span className="text-xs text-muted">
          Klik foto untuk melihat layar penuh
        </span>
      </div>

      {/* Grid Thumbnail Foto */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
        {attachments.map((att, index) => {
          const isFailed = failedImageIds.has(att.id);
          const isDeletingThis =
            deleteMutation.isPending && deletingAttachment?.id === att.id;

          return (
            <div
              key={att.id}
              className="group relative aspect-4/3 overflow-hidden rounded-ds-md border border-border-subtle bg-surface-subtle shadow-2xs transition hover:border-accent/50 hover:shadow-sm"
            >
              {isFailed ? (
                <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center text-muted">
                  <ImageOff className="mb-1.5 h-6 w-6" aria-hidden="true" />
                  <span className="text-[11px] font-medium leading-snug">
                    Gambar tidak dapat dimuat
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleOpenLightbox(index)}
                  className="relative h-full w-full cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                  aria-label={`Buka foto ${index + 1}: ${att.fileName}`}
                >
                  <img
                    src={att.url || ''}
                    alt={att.fileName}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onLoad={() => handleImageLoad(att.id)}
                    onError={() => handleImageError(att.id)}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-pill bg-black/60 px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 backdrop-blur-xs transition group-hover:opacity-100"
                  >
                    <Expand className="h-3 w-3" />
                    <span>Perbesar</span>
                  </span>
                </button>
              )}

              {/* Tombol Hapus Foto */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDeletingAttachment(att);
                }}
                disabled={deleteMutation.isPending}
                aria-label={`Hapus foto ${att.fileName}`}
                className="absolute top-2 right-2 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-pill bg-black/65 text-white backdrop-blur-xs transition hover:bg-danger-solid focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isDeletingThis ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Lightbox Modal (Frame 06B) */}
      <PhotoLightbox
        attachments={attachments}
        currentIndex={selectedPhotoIndex}
        isOpen={lightboxOpen}
        onClose={handleCloseLightbox}
        onNavigate={handleNavigateLightbox}
      />

      {/* Modal Konfirmasi Hapus Foto */}
      <ConfirmModal
        isOpen={Boolean(deletingAttachment)}
        title="Hapus Foto Dokumentasi?"
        message="Foto ini akan dihapus dari catatan logbook dan dipindahkan ke Tempat Sampah Google Drive Anda."
        confirmText="Hapus Foto"
        cancelText="Batal"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deleteMutation.isPending) {
            setDeletingAttachment(null);
          }
        }}
      />
    </div>
  );
}
