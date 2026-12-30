import { MAX_ATTACHMENTS } from '@daydone/shared';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDeleteLog, useLogDetail } from '../api/logs.js';
import { useAuth } from '../auth/auth-context.js';
import { PhotoGallery } from '../components/attachments/photo-gallery.js';
import { PhotoUploadDropzone } from '../components/attachments/photo-upload-dropzone.js';
import { ConfirmModal } from '../components/common/confirm-modal.js';
import { ErrorState } from '../components/common/error-state.js';
import { DetailSkeleton } from '../components/common/loading-skeleton.js';
import { NotFoundState } from '../components/common/not-found-state.js';
import { DriveBanner } from '../components/drive/drive-banner.js';
import { TagBadge } from '../components/tags/tag-badge.js';
import { Badge } from '../components/ui/badge.js';
import { Button, buttonVariants } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import { formatDateIndonesian } from '../lib/date.js';

export function LogDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const { data: log, isLoading, isError, error, refetch } = useLogDetail(id);
  const deleteMutation = useDeleteLog();

  const handleCopyDescription = async () => {
    if (!log?.description) return;
    try {
      await navigator.clipboard.writeText(log.description);
      if (!isMountedRef.current) return;

      setIsCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        if (isMountedRef.current) {
          setIsCopied(false);
        }
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      // Abaikan bila clipboard API dicegah browser
    }
  };

  if (isLoading) {
    return <DetailSkeleton />;
  }

  // Cek apakah error merupakan 404 Not Found
  const errorStatus =
    error && typeof error === 'object'
      ? (error as { statusCode?: number; status?: number }).statusCode ??
        (error as { statusCode?: number; status?: number }).status
      : undefined;
  const is404 = errorStatus === 404;

  if (isError || !log) {
    if (is404) {
      return (
        <NotFoundState
          title="Logbook Tidak Ditemukan"
          message="Logbook ini mungkin telah dihapus atau Anda tidak memiliki izin untuk melihatnya."
        />
      );
    }

    return (
      <ErrorState
        title="Gagal Memuat Detail Logbook"
        message="Terjadi kendala saat mengambil rincian logbook dari server."
        onRetry={() => refetch()}
      />
    );
  }

  const handleDelete = async () => {
    if (!id || deleteMutation.isPending) return;
    try {
      await deleteMutation.mutateAsync(id);
      if (!isMountedRef.current) return;
      setIsDeleteOpen(false);
      navigate('/');
    } catch {
      // Error ditampilkan melalui deleteMutation.isError
    }
  };

  const attachments = log.attachments || [];
  const tags = log.tags ?? [];
  const remainingSlots = Math.max(0, MAX_ATTACHMENTS - attachments.length);
  const formattedDate = formatDateIndonesian(log.date);

  const driveBadge =
    user?.driveStatus === 'CONNECTED'
      ? { variant: 'success' as const, label: 'Tersinkron Drive/DayDone' }
      : user?.driveStatus === 'NEEDS_RECONNECT'
        ? { variant: 'warning' as const, label: 'Drive Perlu Rekoneksi' }
        : { variant: 'neutral' as const, label: 'Drive Belum Terhubung' };

  return (
    <div className="space-y-6">
      {/* Banner Peringatan Google Drive bila belum terhubung / terputus */}
      <DriveBanner />

      {/* Top Action Bar & Breadcrumb (Sesuai Frame 06A FigCraft) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-pill text-xs font-semibold text-muted transition hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Dashboard</span>
          </Link>
          <p className="text-xs text-muted">
            Detail Logbook Magang
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={isCopied ? 'emerald' : 'soft-periwinkle'}
            size="sm"
            onClick={handleCopyDescription}
            title="Salin deskripsi logbook ke papan klip"
          >
            {isCopied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Salin Teks</span>
              </>
            )}
          </Button>

          <Link
            to={`/logs/${log.id}/edit`}
            className={buttonVariants({ variant: 'dark', size: 'sm' })}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ubah</span>
          </Link>

          <Button
            variant="danger-soft"
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={() => setIsDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hapus</span>
          </Button>
        </div>
      </div>

      {/* Status live region untuk feedback salin teks */}
      <p role="status" aria-live="polite" className="sr-only">
        {isCopied ? 'Deskripsi logbook berhasil disalin ke papan klip.' : ''}
      </p>

      {/* Alert error mutasi hapus jika gagal */}
      {deleteMutation.isError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-ds-md border border-danger-solid/35 bg-danger-bg px-4 py-3 text-xs font-medium text-danger-ink"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-danger-solid"
            aria-hidden="true"
          />
          <span>
            {deleteMutation.error instanceof Error && deleteMutation.error.message
              ? deleteMutation.error.message
              : 'Gagal menghapus logbook. Silakan coba lagi.'}
          </span>
        </div>
      )}

      {/* Layout 2-Kolom Desktop Bento (Frame 06A FigCraft) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kolom Kiri (7/12): Header Tanggal Sky Pastel + Deskripsi Teks Murni */}
        <Card
          variant="white"
          radius="bento"
          className="space-y-6 p-6 sm:p-7 lg:col-span-7"
        >
          {/* Pastel Sky Date Header Card */}
          <div className="rounded-ds-md border border-bento-sky-border bg-bento-sky p-5 text-bento-sky-ink">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider opacity-85">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tanggal Pelaksanaan</span>
                </div>
                <h1 className="font-display text-xl font-bold leading-snug tracking-tight sm:text-2xl">
                  {formattedDate}
                </h1>
              </div>

              <Badge variant={driveBadge.variant} dot>
                {driveBadge.label}
              </Badge>
            </div>

            <p className="mt-2.5 text-xs font-medium opacity-90 tabular-nums">
              {attachments.length}/{MAX_ATTACHMENTS} lampiran foto tersimpan
            </p>

            {/* Tag logbook: tautan ke koleksi tag (halaman ini bukan tautan, jadi aman) */}
            {tags.length > 0 && (
              <ul aria-label="Tag logbook" className="mt-3 flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <li key={tag.id} className="max-w-full">
                    <TagBadge tag={tag} size="md" to={`/tags/${tag.id}`} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Deskripsi Kegiatan (Teks murni dengan whitespace-pre-wrap, TANPA dangerouslySetInnerHTML) */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted">
              Catatan Aktivitas Magang
            </h2>
            <div className="rounded-ds-md border border-border-subtle bg-surface-subtle/60 p-4 sm:p-5">
              <p className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-primary sm:text-[15px]">
                {log.description}
              </p>
            </div>
          </div>
        </Card>

        {/* Kolom Kanan (5/12): Galeri Dokumentasi & Dropzone Unggah Foto */}
        <Card
          variant="white"
          radius="bento"
          className="space-y-6 p-6 lg:col-span-5"
        >
          {attachments.length > 0 && (
            <PhotoGallery attachments={attachments} logId={log.id} />
          )}

          <div
            className={
              attachments.length > 0
                ? 'border-t border-border-subtle pt-5'
                : ''
            }
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-primary">
                {attachments.length > 0
                  ? 'Tambah Foto Dokumentasi'
                  : 'Foto Dokumentasi'}
              </h2>
              <Badge
                variant={remainingSlots === 0 ? 'warning' : 'neutral'}
                className="tabular-nums"
              >
                {remainingSlots === 0
                  ? `Penuh (${MAX_ATTACHMENTS}/${MAX_ATTACHMENTS})`
                  : `Sisa ${remainingSlots}/${MAX_ATTACHMENTS}`}
              </Badge>
            </div>

            <PhotoUploadDropzone
              logId={log.id}
              currentAttachmentCount={attachments.length}
              driveStatus={user?.driveStatus}
            />
          </div>
        </Card>
      </div>

      {/* Modal Dialog Konfirmasi Hapus Logbook */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        title="Hapus Logbook?"
        message={`Apakah Anda yakin ingin menghapus catatan logbook tanggal ${formattedDate}? Tindakan ini akan menghapus logbook dan seluruh file foto terkait dari sistem.`}
        confirmText="Ya, Hapus Logbook"
        cancelText="Batal"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleteMutation.isPending) {
            setIsDeleteOpen(false);
          }
        }}
      />
    </div>
  );
}
