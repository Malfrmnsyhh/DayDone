import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_ATTACHMENTS,
  MAX_FILE_SIZE_BYTES,
} from '@daydone/shared';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  FileImage,
  Loader2,
  UploadCloud,
  X,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { uploadAttachmentXHR } from '../../api/attachments.js';
import { cn } from '../../lib/cn.js';
import { Badge } from '../ui/badge.js';

export interface PhotoUploadDropzoneProps {
  logId: string;
  currentAttachmentCount: number;
  driveStatus?: string;
  onUploadSuccess?: () => void;
  className?: string;
}

interface FileQueueItem {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  errorMessage?: string;
}

export function PhotoUploadDropzone({
  logId,
  currentAttachmentCount,
  driveStatus = 'CONNECTED',
  onUploadSuccess,
  className = '',
}: PhotoUploadDropzoneProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Pelacakan Object URL secara eksplisit agar tidak ter-revoke saat state progress berubah (anti memory leak & anti broken preview)
  const previewUrlsRef = useRef<Set<string>>(new Set());
  const isMountedRef = useRef(true);
  const isUploadingRef = useRef(false);

  const [isDragOver, setIsDragOver] = useState(false);
  const [queue, setQueue] = useState<FileQueueItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');

  const revokeAllPreviewUrls = () => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    previewUrlsRef.current.clear();
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      revokeAllPreviewUrls();
    };
  }, []);

  const remainingSlots = Math.max(0, MAX_ATTACHMENTS - currentAttachmentCount);
  const isDriveReady = driveStatus === 'CONNECTED';
  const isLimitReached = remainingSlots <= 0;
  const isDisabled = isLimitReached || !isDriveReady || isUploading;

  const startSequentialUpload = async (items: FileQueueItem[]) => {
    isUploadingRef.current = true;
    setIsUploading(true);
    let successCount = 0;

    for (let i = 0; i < items.length; i++) {
      if (!isMountedRef.current) break;
      const item = items[i];

      setQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'uploading' } : q)),
      );

      try {
        await uploadAttachmentXHR(logId, item.file, (percent) => {
          if (!isMountedRef.current) return;
          setQueue((prev) =>
            prev.map((q) => (q.id === item.id ? { ...q, progress: percent } : q)),
          );
        });

        successCount += 1;
        if (isMountedRef.current) {
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id ? { ...q, progress: 100, status: 'completed' } : q,
            ),
          );
        }
      } catch (err: unknown) {
        if (!isMountedRef.current) break;
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Gagal mengunggah foto.';
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'error', errorMessage: msg } : q,
          ),
        );
      }
    }

    isUploadingRef.current = false;
    if (!isMountedRef.current) return;

    setIsUploading(false);

    if (successCount > 0) {
      setStatusAnnouncement(
        `${successCount} dari ${items.length} foto berhasil diunggah ke Google Drive.`,
      );
      queryClient.invalidateQueries({ queryKey: ['logs', 'detail', logId] });
      queryClient.invalidateQueries({ queryKey: ['logs', 'list'] });
      onUploadSuccess?.();
    }
  };

  const validateAndQueueFiles = (files: FileList | File[]) => {
    if (isUploadingRef.current || isDisabled) return;

    setGeneralError(null);
    setStatusAnnouncement('');
    const fileList = Array.from(files);

    if (fileList.length === 0) return;

    if (fileList.length > remainingSlots) {
      setGeneralError(
        `Maksimal ${MAX_ATTACHMENTS} foto per logbook. Saat ini Anda hanya dapat menambahkan ${remainingSlots} foto lagi.`,
      );
      return;
    }

    // Validasi seluruh file sebelum membuat Object URL agar tidak bocor jika salah satu file ditolak
    for (const file of fileList) {
      if (
        !ALLOWED_IMAGE_MIME_TYPES.includes(
          file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
        )
      ) {
        setGeneralError(
          `Format file "${file.name}" tidak didukung. Hanya file JPG, PNG, dan WebP yang diperbolehkan.`,
        );
        return;
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setGeneralError(
          `Ukuran file "${file.name}" melebihi batas 10 MB (${(file.size / (1024 * 1024)).toFixed(1)} MB).`,
        );
        return;
      }
    }

    // Bersihkan preview antrean sebelumnya sebelum membuat antrean baru
    revokeAllPreviewUrls();

    const newQueueItems: FileQueueItem[] = fileList.map((file, idx) => {
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.add(previewUrl);
      return {
        id: `${file.name}-${file.size}-${Date.now()}-${idx}`,
        file,
        previewUrl,
        progress: 0,
        status: 'pending',
      };
    });

    setQueue(newQueueItems);
    void startSequentialUpload(newQueueItems);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDisabled) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (isDisabled) return;
    if (e.dataTransfer.files) {
      validateAndQueueFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      validateAndQueueFiles(e.target.files);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const clearQueue = () => {
    if (isUploadingRef.current) return;
    revokeAllPreviewUrls();
    setQueue([]);
    setGeneralError(null);
    setStatusAnnouncement('');
  };

  const completedCount = queue.filter((q) => q.status === 'completed').length;

  return (
    <div className={cn('space-y-4', className)}>
      {/* Status Live Region untuk screen reader tanpa mencuri fokus */}
      <p role="status" aria-live="polite" className="sr-only">
        {statusAnnouncement}
      </p>

      {/* Dropzone Container (Sesuai Komponen 07B FigCraft) */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => {
          if (!isDisabled) {
            fileInputRef.current?.click();
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !isDisabled) {
            e.preventDefault();
            fileInputRef.current?.click();
          } else if (e.key === ' ' && !isDisabled) {
            e.preventDefault();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' && !isDisabled) {
            fileInputRef.current?.click();
          }
        }}
        tabIndex={isDisabled ? -1 : 0}
        role="button"
        aria-disabled={isDisabled}
        aria-label="Area unggah foto dokumentasi"
        className={cn(
          'group relative flex flex-col items-center justify-center rounded-bento border-2 border-dashed p-6 text-center transition-all',
          'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card',
          isDisabled
            ? 'cursor-not-allowed border-border-subtle bg-surface-subtle/75 text-muted'
            : isDragOver
              ? 'cursor-copy border-accent bg-selected-bg/90 ring-4 ring-accent/25'
              : 'cursor-pointer border-border-default bg-surface-subtle/80 hover:border-accent hover:bg-selected-bg/30 dark:border-border-default dark:bg-surface-subtle/90 dark:hover:border-accent dark:hover:bg-selected-bg/60',
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          disabled={isDisabled}
          onChange={handleFileChange}
        />

        <div
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-ds-md border transition',
            isDisabled
              ? 'border-border-subtle bg-card text-muted'
              : isDragOver
                ? 'border-action-primary-bg bg-action-primary-bg text-action-primary-ink scale-105'
                : 'border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink group-hover:scale-105 group-hover:border-accent',
          )}
        >
          {isUploading ? (
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          ) : (
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          )}
        </div>

        <div className="mt-3.5 space-y-1">
          <p className="font-display text-sm font-bold text-primary">
            {isLimitReached
              ? 'Batas Maksimal 5 Foto Tercapai'
              : !isDriveReady
                ? 'Akses Google Drive Diperlukan'
                : isDragOver
                  ? 'Lepaskan foto di sini...'
                  : 'Tarik & lepas foto ke sini, atau klik untuk memilih'}
          </p>
          <p className="text-xs leading-relaxed text-muted">
            {isLimitReached
              ? 'Hapus foto yang ada terlebih dahulu jika ingin menambahkan foto baru.'
              : !isDriveReady
                ? 'Hubungkan Google Drive pada banner di atas untuk mengaktifkan unggah foto.'
                : `Format JPG, PNG, atau WebP hingga 10 MB per foto (sisa kuota: ${remainingSlots} foto)`}
          </p>
        </div>

        {!isLimitReached && isDriveReady && (
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
            <span
              aria-hidden="true"
              className={cn(
                'inline-flex items-center rounded-pill border px-3.5 py-1 text-xs font-semibold transition',
                isDragOver
                  ? 'border-action-primary-bg bg-action-primary-bg text-action-primary-ink'
                  : 'border-border-default bg-card text-primary group-hover:border-accent',
              )}
            >
              {isUploading ? 'Mengunggah foto...' : 'Pilih Foto'}
            </span>
            <Badge variant="success" className="px-3 py-1 text-[11px]">
              EXIF GPS dihapus otomatis · Maks. 2048px
            </Badge>
          </div>
        )}
      </div>

      {/* Pesan Kesalahan Validasi Umum */}
      {generalError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-ds-md border border-danger-solid/35 bg-danger-bg px-4 py-3 text-xs font-medium text-danger-ink"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-danger-solid"
            aria-hidden="true"
          />
          <span>{generalError}</span>
        </div>
      )}

      {/* Antrean & Progress Unggahan XHR */}
      {queue.length > 0 && (
        <div className="dd-card-elevated space-y-3 rounded-bento border border-border-default bg-card p-4">
          <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
            <h4 className="font-display text-xs font-bold text-primary tabular-nums">
              Proses Unggahan ({completedCount}/{queue.length} Selesai)
            </h4>
            {!isUploading && (
              <button
                type="button"
                onClick={clearQueue}
                className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-pill px-2.5 text-xs font-semibold text-muted transition hover:bg-surface-subtle hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tutup</span>
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {queue.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-ds-md border border-border-subtle bg-surface-subtle/60 p-3 text-xs"
              >
                {/* Thumbnail Preview */}
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-10 w-10 shrink-0 rounded-ds-xs border border-border-subtle object-cover"
                />

                {/* File info & Progress */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className="truncate font-semibold text-primary"
                      title={item.file.name}
                    >
                      {item.file.name}
                    </p>
                    <span className="shrink-0 text-[11px] font-medium text-muted tabular-nums">
                      {(item.file.size / 1024).toFixed(0)} KB
                    </span>
                  </div>

                  {/* Semantic Native Progress Bar */}
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <progress
                      value={item.progress}
                      max={100}
                      data-status={item.status}
                      aria-label={`Progres unggah ${item.file.name}`}
                      className="dd-progress h-2 w-full"
                    />
                    <span className="shrink-0 text-[11px] font-semibold text-secondary tabular-nums">
                      {item.progress}%
                    </span>
                  </div>

                  {/* Error detail */}
                  {item.status === 'error' && item.errorMessage && (
                    <p className="mt-1 text-[11px] font-medium text-danger-ink">
                      {item.errorMessage}
                    </p>
                  )}
                </div>

                {/* Status Icon */}
                <div className="shrink-0">
                  {item.status === 'uploading' && (
                    <Loader2
                      className="h-4 w-4 animate-spin text-accent"
                      aria-hidden="true"
                    />
                  )}
                  {item.status === 'completed' && (
                    <CheckCircle2
                      className="h-4 w-4 text-success-solid"
                      aria-hidden="true"
                    />
                  )}
                  {item.status === 'error' && (
                    <AlertCircle
                      className="h-4 w-4 text-danger-solid"
                      aria-hidden="true"
                    />
                  )}
                  {item.status === 'pending' && (
                    <FileImage
                      className="h-4 w-4 text-muted"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
