import {
  createLogSchema,
  MAX_ATTACHMENTS,
  MAX_DESCRIPTION_LENGTH,
  MAX_TAGS_PER_LOG,
  type CreateLogDto,
} from '@daydone/shared';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Loader2,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Link,
  useBlocker,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { ApiError } from '../api/api-error.js';
import { useCreateLog, useLogDetail, useUpdateLog } from '../api/logs.js';
import { useTags } from '../api/tags.js';
import { useAuth } from '../auth/auth-context.js';
import { PhotoGallery } from '../components/attachments/photo-gallery.js';
import { PhotoUploadDropzone } from '../components/attachments/photo-upload-dropzone.js';
import { ConfirmModal } from '../components/common/confirm-modal.js';
import { DetailSkeleton } from '../components/common/loading-skeleton.js';
import { NotFoundState } from '../components/common/not-found-state.js';
import { DriveBanner } from '../components/drive/drive-banner.js';
import type { LogbookDraftFromSchedule } from '../components/schedule/schedule-layout.js';
import { TagPicker } from '../components/tags/tag-picker.js';
import { Badge } from '../components/ui/badge.js';
import { Button, buttonVariants } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import { cn } from '../lib/cn.js';
import {
  getTodayLocalDateString,
  isValidLocalDateString,
  shiftLocalDateString,
} from '../lib/date.js';
import { zodResolver } from '../lib/zod-resolver.js';

function sameTagIds(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

function parseScheduleDraftFromLocationState(
  state: unknown,
): LogbookDraftFromSchedule | null {
  if (!state || typeof state !== 'object' || !('scheduleDraft' in state)) {
    return null;
  }
  const candidate = (state as { scheduleDraft?: unknown }).scheduleDraft;
  if (!candidate || typeof candidate !== 'object') return null;
  const draft = candidate as Partial<LogbookDraftFromSchedule>;
  if (
    typeof draft.date !== 'string' ||
    typeof draft.description !== 'string' ||
    !Array.isArray(draft.tagIds) ||
    typeof draft.sourceEventTitle !== 'string'
  ) {
    return null;
  }
  return {
    date: draft.date,
    description: draft.description,
    tagIds: draft.tagIds.filter((item): item is string => typeof item === 'string'),
    sourceEventId:
      typeof draft.sourceEventId === 'string' ? draft.sourceEventId : '',
    sourceEventTitle: draft.sourceEventTitle,
    dateClampedToToday: Boolean(draft.dateClampedToToday),
  };
}

export function LogFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const today = getTodayLocalDateString();
  const yesterday = shiftLocalDateString(today, -1);
  const [searchParams] = useSearchParams();

  const dateHintId = useId();
  const dateErrorId = useId();
  const descHintId = useId();
  const descErrorId = useId();

  // Draft opsional dari tombol "Buat Logbook" pada jadwal selesai (hanya mode buat; tidak pernah auto-save)
  const scheduleDraft = !isEdit
    ? parseScheduleDraftFromLocationState(location.state)
    : null;

  // Tanggal awal dari draft jadwal atau query ?date=YYYY-MM-DD (validasi kalender nyata & tidak melebihi hari ini)
  const requestedDate = scheduleDraft?.date ?? searchParams.get('date');
  const initialDate =
    !isEdit &&
    requestedDate &&
    isValidLocalDateString(requestedDate) &&
    requestedDate <= today
      ? requestedDate
      : today;

  const [conflictLogId, setConflictLogId] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);

  // Ref sinkron agar navigasi sukses tidak terblokir oleh useBlocker dan mencegah double-submit / stale reset
  const allowNavigationRef = useRef(false);
  const isSubmittingRef = useRef(false);
  const isMountedRef = useRef(true);
  const initializedLogIdRef = useRef<string | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Detail query untuk mode edit
  const {
    data: detailLog,
    isLoading: isDetailLoading,
    isError: isDetailError,
  } = useLogDetail(id);

  const createMutation = useCreateLog();
  const updateMutation = useUpdateLog(id || '');

  // Daftar tag milik user untuk TagPicker dan pre-select ?tagId=
  const { data: tagsData, isLoading: isTagsLoading } = useTags();
  const userTags = Array.isArray(tagsData) ? tagsData : [];

  // Pre-select awal dari draft jadwal selesai atau ?tagId= (hanya mode buat, hanya ID tag yang masih tersedia)
  const requestedTagId = searchParams.get('tagId');
  const availableUserTagIds = new Set(userTags.map((tag) => tag.id));
  const preselectedTagIds = !isEdit
    ? scheduleDraft && scheduleDraft.tagIds.length > 0
      ? scheduleDraft.tagIds
          .filter((tagId) => availableUserTagIds.has(tagId))
          .slice(0, MAX_TAGS_PER_LOG)
      : requestedTagId && availableUserTagIds.has(requestedTagId)
        ? [requestedTagId]
        : []
    : [];

  const {
    register,
    handleSubmit,
    watch,
    reset,
    resetField,
    setValue,
    formState: { errors, isDirty },
  } = useForm<CreateLogDto>({
    resolver: zodResolver(createLogSchema),
    defaultValues: {
      date: initialDate,
      description: scheduleDraft?.description ?? '',
      tagIds: [],
    },
  });

  const dateValue = watch('date') || '';
  const descriptionValue = watch('description') || '';
  const tagIdsValue = watch('tagIds') ?? [];
  // Nilai awal tag (mode ubah: dari log; mode buat: [] atau ?tagId=) sebagai pembanding "kotor".
  const defaultTagIdsRef = useRef<string[]>([]);

  // Isi form SEKALI per ID logbook agar refetch background (mis. habis unggah/hapus foto) tidak menghapus ketikan belum disimpan
  useEffect(() => {
    if (isEdit && detailLog && initializedLogIdRef.current !== detailLog.id) {
      initializedLogIdRef.current = detailLog.id;
      // Tag awal dari logbook, tanpa auto-tag: tag lama tidak ditimpa saat form dibuka
      const initialTagIds = (detailLog.tags ?? []).map((tag) => tag.id);
      defaultTagIdsRef.current = initialTagIds;
      reset({
        date: detailLog.date,
        description: detailLog.description,
        tagIds: initialTagIds,
      });
    }
  }, [isEdit, detailLog, reset]);

  // Pre-select draft jadwal / ?tagId= sebagai nilai AWAL (bukan perubahan) agar form tidak langsung kotor
  const preselectAppliedRef = useRef(false);
  const preselectedKey = preselectedTagIds.join(',');
  // Dicatat saat render (bukan di efek): efek anak (TagPicker) berjalan lebih dulu daripada
  // efek induk, sehingga nilai awal harus sudah siap sebelum sinkronisasi pertamanya.
  if (preselectedTagIds.length > 0 && !preselectAppliedRef.current) {
    defaultTagIdsRef.current = preselectedTagIds;
  }
  useEffect(() => {
    if (preselectedKey && !preselectAppliedRef.current) {
      preselectAppliedRef.current = true;
      const nextIds = preselectedKey.split(',');
      resetField('tagIds', { defaultValue: nextIds });
      setValue('tagIds', nextIds, {
        shouldDirty: false,
        shouldValidate: false,
      });
    }
  }, [preselectedKey, resetField, setValue]);

  // Cegah navigasi SPA jika ada perubahan belum tersimpan (memakai ref sinkron agar sukses simpan langsung lolos)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty &&
      !allowNavigationRef.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );

  // Cegah penutupan tab atau reload browser jika form kotor
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty && !allowNavigationRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  if (isEdit && isDetailLoading) {
    return <DetailSkeleton />;
  }

  if (isEdit && (isDetailError || !detailLog)) {
    return <NotFoundState />;
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleQuickDateSelect = (targetDate: string) => {
    setConflictLogId(null);
    setGeneralError(null);
    setValue('date', targetDate, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const onSubmit = async (values: CreateLogDto) => {
    if (isSubmittingRef.current || isPending) return;

    isSubmittingRef.current = true;
    setConflictLogId(null);
    setGeneralError(null);

    try {
      // tagIds SELALU dikirim eksplisit (termasuk []) agar server menyimpan persis
      // sesuai tampilan form dan tidak menjalankan auto-tag tersembunyi.
      const tagIds = values.tagIds ?? [];
      const res = isEdit
        ? await updateMutation.mutateAsync({
            date: values.date,
            description: values.description,
            tagIds,
          })
        : await createMutation.mutateAsync({
            date: values.date,
            description: values.description,
            tagIds,
          });

      if (!isMountedRef.current) return;

      // Tandai navigasi aman secara sinkron sebelum navigate agar useBlocker tidak memblokir redirect
      allowNavigationRef.current = true;
      reset(values);
      navigate(`/logs/${res.id}`);
    } catch (err: unknown) {
      if (!isMountedRef.current) return;

      if (err instanceof ApiError) {
        if (err.code === 'LOG_DATE_CONFLICT') {
          setConflictLogId(err.existingLogId || null);
          setGeneralError(err.message);
          return;
        }
        setGeneralError(err.message);
      } else {
        setGeneralError(
          'Gagal menyimpan logbook. Pastikan koneksi atau server aktif.',
        );
      }
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const attachments = detailLog?.attachments || [];
  const hasDateError = Boolean(errors.date || conflictLogId);
  const dateDescribedBy = errors.date
    ? `${dateHintId} ${dateErrorId}`
    : dateHintId;
  const descDescribedBy = errors.description
    ? `${descHintId} ${descErrorId}`
    : descHintId;

  const isDescOverLimit = descriptionValue.length > MAX_DESCRIPTION_LENGTH;
  const isDescNearLimit =
    !isDescOverLimit &&
    descriptionValue.length >= MAX_DESCRIPTION_LENGTH - 500;

  return (
    <div className="space-y-6">
      {/* Banner Google Drive jika belum terhubung / kedaluwarsa */}
      <DriveBanner />

      {/* Top Navigation & Status Header (Sesuai Frame 05 FigCraft) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            to={isEdit ? `/logs/${id}` : '/'}
            className="inline-flex items-center gap-1.5 rounded-pill text-xs font-semibold text-muted transition hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{isEdit ? 'Kembali ke Detail' : 'Kembali ke Dashboard'}</span>
          </Link>
          <h1 className="font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">
            {isEdit ? 'Ubah Catatan Logbook' : 'Tulis Logbook Baru'}
          </h1>
          <p className="text-xs text-muted sm:text-sm">
            {isEdit
              ? 'Perbarui tanggal atau deskripsi catatan magang Anda.'
              : 'Catat kegiatan magang harian Anda beserta ringkasan pembelajarannya.'}
          </p>
        </div>

        <Badge
          variant={isDirty ? 'warning' : 'periwinkle'}
          dot
          className="self-start sm:self-auto"
        >
          {isDirty
            ? 'Perubahan Belum Tersimpan'
            : 'Proteksi Perubahan Aktif'}
        </Badge>
      </div>

      {/* Layout 2-Kolom Desktop Bento (Frame 05 FigCraft: 7:5) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kolom Kiri (7/12): Form Tanggal & Deskripsi */}
        <Card
          variant="white"
          radius="bento"
          className="p-6 sm:p-7 lg:col-span-7"
        >
          {/* Banner informatif saat form diisi dari draft jadwal selesai */}
          {scheduleDraft && (
            <div
              role="status"
              className="mb-5 rounded-ds-md border border-bento-periwinkle-border bg-bento-periwinkle/60 px-4 py-3 text-xs text-bento-periwinkle-ink"
            >
              <p className="font-bold">
                Draft diisi dari jadwal selesai: {scheduleDraft.sourceEventTitle}
              </p>
              <p className="mt-0.5 leading-relaxed opacity-90">
                Tinjau dan ubah isi catatan sesuai kebutuhan, lalu klik Simpan
                Logbook.
                {scheduleDraft.dateClampedToToday
                  ? ' Tanggal diselaraskan ke hari ini karena jadwal berada di masa depan.'
                  : ''}
              </p>
            </div>
          )}

          {/* Alert Error Konflik 409 atau Error Umum (Komponen 07A) */}
          {generalError && (
            <div
              role="alert"
              className="mb-6 rounded-ds-md border border-danger-solid/40 bg-danger-bg p-4 text-xs text-danger-ink"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-danger-solid"
                  aria-hidden="true"
                />
                <div className="flex-1 space-y-2.5">
                  <p className="font-semibold leading-snug">{generalError}</p>
                  {conflictLogId && (
                    <div>
                      <Link
                        to={`/logs/${conflictLogId}`}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-pill bg-danger-solid px-4 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:opacity-92 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-danger-bg"
                      >
                        <span>Buka logbook tanggal itu</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6"
          >
            {/* Input Tanggal (Komponen 07A — TIDAK di-disable pada mode edit sesuai US-07) */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="date-input"
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary"
                >
                  <Calendar className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>Tanggal Logbook</span>
                </label>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickDateSelect(today)}
                    aria-pressed={dateValue === today}
                    className={cn(
                      'inline-flex min-h-[32px] cursor-pointer items-center rounded-pill border px-3 py-1 text-[11px] font-semibold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                      dateValue === today
                        ? 'border-selected-border bg-selected-bg text-selected-ink'
                        : 'border-border-default bg-surface-subtle text-secondary hover:text-primary',
                    )}
                  >
                    Hari Ini
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDateSelect(yesterday)}
                    aria-pressed={dateValue === yesterday}
                    className={cn(
                      'inline-flex min-h-[32px] cursor-pointer items-center rounded-pill border px-3 py-1 text-[11px] font-semibold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                      dateValue === yesterday
                        ? 'border-selected-border bg-selected-bg text-selected-ink'
                        : 'border-border-default bg-surface-subtle text-secondary hover:text-primary',
                    )}
                  >
                    Kemarin
                  </button>
                </div>
              </div>

              <div className="max-w-xs">
                <input
                  id="date-input"
                  type="date"
                  max={today}
                  aria-invalid={hasDateError ? 'true' : 'false'}
                  aria-describedby={dateDescribedBy}
                  {...register('date', {
                    onChange: () => {
                      if (conflictLogId) setConflictLogId(null);
                    },
                  })}
                  className={cn(
                    'min-h-[44px] w-full rounded-ds-sm border px-3.5 py-2.5 text-sm font-medium tabular-nums shadow-2xs transition focus:outline-hidden focus:ring-2',
                    hasDateError
                      ? 'border-danger-solid bg-danger-bg/50 text-danger-ink focus:border-danger-solid focus:ring-danger-solid/25'
                      : 'border-border-default bg-surface-subtle/50 text-primary focus:border-accent focus:bg-card focus:ring-accent/25',
                  )}
                />
              </div>

              {errors.date && (
                <p
                  id={dateErrorId}
                  className="text-xs font-semibold text-danger-ink"
                >
                  {errors.date.message}
                </p>
              )}

              <p id={dateHintId} className="text-[11px] text-muted">
                Maksimal tanggal hari ini menurut zona waktu perangkat Anda · 1 logbook
                per tanggal.
              </p>
            </div>

            {/* Input Deskripsi Kegiatan Magang */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="desc-input"
                  className="text-xs font-bold uppercase tracking-wider text-secondary"
                >
                  Deskripsi Kegiatan Magang
                </label>

                <span
                  className={cn(
                    'rounded-pill px-2.5 py-0.5 text-[11px] font-semibold tabular-nums',
                    isDescOverLimit
                      ? 'bg-danger-bg text-danger-ink'
                      : isDescNearLimit
                        ? 'bg-warning-bg text-warning-ink'
                        : 'bg-surface-subtle text-muted',
                  )}
                >
                  {descriptionValue.length} / {MAX_DESCRIPTION_LENGTH} karakter
                </span>
              </div>

              <textarea
                id="desc-input"
                rows={9}
                aria-invalid={errors.description ? 'true' : 'false'}
                aria-describedby={descDescribedBy}
                placeholder="Jelaskan aktivitas, fitur yang dikerjakan, kendala yang dihadapi, atau wawasan baru yang Anda pelajari hari ini..."
                {...register('description')}
                className={cn(
                  'w-full rounded-ds-md border p-4 text-sm leading-relaxed shadow-2xs transition placeholder:text-muted focus:outline-hidden focus:ring-2',
                  errors.description
                    ? 'border-danger-solid bg-danger-bg/40 text-primary focus:border-danger-solid focus:ring-danger-solid/25'
                    : 'border-border-default bg-surface-subtle/50 text-primary focus:border-accent focus:bg-card focus:ring-accent/25',
                )}
              />

              {errors.description && (
                <p
                  id={descErrorId}
                  className="text-xs font-semibold text-danger-ink"
                >
                  {errors.description.message}
                </p>
              )}

              <p id={descHintId} className="text-[11px] text-muted">
                Spasi di awal/akhir dipangkas otomatis · Disajikan sebagai teks murni
                (aman dari XSS).
              </p>
            </div>

            {/* Tag logbook: auto-tag real-time (mode buat) / tag awal tidak ditimpa (mode ubah) */}
            {isTagsLoading ? (
              <p role="status" className="text-xs text-muted">
                Memuat tag...
              </p>
            ) : (
              <TagPicker
                tags={userTags}
                value={tagIdsValue}
                mode={isEdit || Boolean(scheduleDraft) ? 'manual' : 'auto'}
                description={descriptionValue}
                initialManualIds={preselectedTagIds}
                onChange={(ids) =>
                  // shouldDirty hanya bila berbeda dari nilai awal: sinkronisasi awal
                  // TagPicker (pre-select ?tagId=) bukan perubahan dari pengguna.
                  setValue('tagIds', ids, {
                    shouldDirty: !sameTagIds(ids, defaultTagIdsRef.current),
                    shouldValidate: false,
                  })
                }
              />
            )}

            {/* Tombol Aksi */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border-subtle pt-5">
              <Link
                to={isEdit ? `/logs/${id}` : '/'}
                className={buttonVariants({ variant: 'secondary', size: 'md' })}
              >
                Batal
              </Link>

              <Button
                type="submit"
                variant="dark"
                size="md"
                disabled={isPending}
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {isPending
                    ? 'Menyimpan...'
                    : isEdit
                      ? 'Simpan Perubahan'
                      : 'Simpan Logbook'}
                </span>
              </Button>
            </div>
          </form>
        </Card>

        {/* Kolom Kanan (5/12): Panel Lampiran Foto (Frame 05 FigCraft) */}
        <Card
          variant="white"
          radius="bento"
          className="space-y-5 p-6 lg:col-span-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-primary tabular-nums">
              Lampiran Foto ({isEdit ? attachments.length : 0}/{MAX_ATTACHMENTS})
            </h2>
            <Badge variant="success" className="px-2.5 py-0.5 text-[11px]">
              EXIF GPS otomatis dihapus
            </Badge>
          </div>

          {isEdit && detailLog ? (
            <div className="space-y-5">
              {attachments.length > 0 && (
                <PhotoGallery attachments={attachments} logId={detailLog.id} />
              )}
              <PhotoUploadDropzone
                logId={detailLog.id}
                currentAttachmentCount={attachments.length}
                driveStatus={user?.driveStatus}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-bento border-2 border-dashed border-bento-periwinkle-border bg-surface-subtle/75 p-5 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-ds-md border border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink shadow-2xs">
                  <Camera className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="font-display text-sm font-bold text-primary">
                  Simpan catatan terlebih dulu untuk unggah foto
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-secondary">
                  Setelah logbook disimpan, Anda otomatis diarahkan ke halaman detail
                  untuk mengunggah hingga {MAX_ATTACHMENTS} foto dokumentasi langsung ke
                  Google Drive pribadi Anda.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <div className="rounded-ds-md border border-bento-sky-border bg-bento-sky p-4 text-bento-sky-ink">
                  <p className="font-display text-xs font-bold">
                    Format &amp; Ukuran Aman
                  </p>
                  <p className="mt-1 text-xs opacity-90">
                    Mendukung JPG, PNG, dan WebP hingga 10 MB per file dengan resize
                    otomatis 2048px.
                  </p>
                </div>
                <div className="rounded-ds-md border border-bento-amber-border bg-bento-amber p-4 text-bento-amber-ink">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <p className="font-display text-xs font-bold">
                      Privasi Google Drive (drive.file)
                    </p>
                  </div>
                  <p className="mt-1 text-xs opacity-90">
                    Foto disimpan di folder DayDone milik Anda dengan metadata GPS
                    terhapus otomatis.
                  </p>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Modal Dialog Konfirmasi Tinggalkan Halaman (Unsaved Changes) */}
      <ConfirmModal
        isOpen={blocker.state === 'blocked'}
        title="Tinggalkan Halaman?"
        message="Perubahan yang Anda ketik pada logbook belum disimpan. Yakin ingin meninggalkan halaman ini?"
        confirmText="Ya, Tinggalkan"
        cancelText="Lanjut Menulis"
        variant="warning"
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      />
    </div>
  );
}
