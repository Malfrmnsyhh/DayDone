import {
  getErrorMessage,
  type ScheduleEvent,
  type ScheduleEventStatus,
  type TagItem,
} from '@daydone/shared';
import {
  Ban,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  MapPin,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../../api/api-error.js';
import {
  useDeleteScheduleEvent,
  useUpdateScheduleEventStatus,
} from '../../api/schedule.js';
import {
  extractAllDayInclusiveDates,
  formatDateLongId,
  formatEventTimeRange,
  isoToZonedParts,
  resolveScheduleTimeZone,
} from '../../lib/schedule-date.js';
import { ConfirmModal } from '../common/confirm-modal.js';
import { TagBadge } from '../tags/tag-badge.js';
import { Badge } from '../ui/badge.js';
import { Button } from '../ui/button.js';
import { buildLogbookDraftFromSchedule } from './schedule-layout.js';
import {
  formatReminderLabel,
  SCHEDULE_STATUS_META,
} from './schedule-style.js';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface ScheduleEventDetailModalProps {
  event: ScheduleEvent | null;
  availableTags: readonly TagItem[];
  today: string;
  onClose: () => void;
  onEdit: (event: ScheduleEvent) => void;
  onEventUpdated?: (event: ScheduleEvent) => void;
  onDeleted?: (id: string) => void;
}

export function ScheduleEventDetailModal({
  event,
  availableTags,
  today,
  onClose,
  onEdit,
  onEventUpdated,
  onDeleted,
}: ScheduleEventDetailModalProps) {
  const titleId = useId();
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const statusMutation = useUpdateScheduleEventStatus();
  const deleteMutation = useDeleteScheduleEvent();
  const isBusy = statusMutation.isPending || deleteMutation.isPending;

  useEffect(() => {
    setActionError(null);
    setIsDeleteConfirmOpen(false);
  }, [event?.id]);

  useEffect(() => {
    if (!event) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();

    return () => {
      previousFocusRef.current?.focus();
    };
  }, [event]);

  useEffect(() => {
    if (!event || isDeleteConfirmOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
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
  }, [event, isDeleteConfirmOpen, isBusy, onClose]);

  if (!event) return null;

  const tz = resolveScheduleTimeZone(event.timezone);
  const statusMeta = SCHEDULE_STATUS_META[event.status];
  const timeLabel = formatEventTimeRange(event, tz);
  const dateDisplay = event.allDay
    ? (() => {
        const { startDate, endDate } = extractAllDayInclusiveDates(
          event.startAt,
          event.endAt,
          tz,
        );
        return endDate > startDate
          ? `${formatDateLongId(startDate)} – ${formatDateLongId(endDate)}`
          : formatDateLongId(startDate);
      })()
    : formatDateLongId(isoToZonedParts(event.startAt, tz).date);

  const handleStatusChange = async (nextStatus: ScheduleEventStatus) => {
    if (isBusy) return;
    setActionError(null);
    try {
      const updated = await statusMutation.mutateAsync({
        id: event.id,
        dto: { status: nextStatus },
      });
      onEventUpdated?.(updated);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setActionError(getErrorMessage(err.code, err.message));
      } else {
        setActionError('Gagal memperbarui status jadwal.');
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (isBusy) return;
    setActionError(null);
    try {
      await deleteMutation.mutateAsync(event.id);
      setIsDeleteConfirmOpen(false);
      onDeleted?.(event.id);
      onClose();
    } catch (err: unknown) {
      setIsDeleteConfirmOpen(false);
      if (err instanceof ApiError) {
        setActionError(getErrorMessage(err.code, err.message));
      } else {
        setActionError('Gagal menghapus jadwal.');
      }
    }
  };

  const handleCreateLogbookDraft = () => {
    const draft = buildLogbookDraftFromSchedule(
      event,
      availableTags.map((t) => t.id),
      today,
    );
    onClose();
    navigate(`/logs/new?date=${draft.date}`, {
      state: { scheduleDraft: draft },
    });
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => {
          if (e.target === e.currentTarget && !isBusy && !isDeleteConfirmOpen) {
            onClose();
          }
        }}
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs overscroll-contain sm:items-center sm:p-4"
      >
        <div
          ref={dialogRef}
          className="dd-overlay-elevated flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-hero border border-border-default bg-card sm:max-w-lg sm:rounded-hero"
        >
          {/* Header detail */}
          <div className="flex items-start justify-between gap-3 border-b border-border-subtle px-5 py-4 sm:px-6">
            <div className="min-w-0 space-y-1.5">
              <Badge variant={statusMeta.badgeVariant} dot>
                {statusMeta.label}
              </Badge>
              <h2
                id={titleId}
                className="font-display text-lg font-bold leading-snug text-primary break-words"
              >
                {event.title}
              </h2>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              disabled={isBusy}
              onClick={onClose}
              aria-label="Tutup detail jadwal"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-surface-subtle text-muted transition hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Isi detail */}
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 text-sm sm:px-6">
            {actionError && (
              <div
                role="alert"
                className="rounded-ds-sm border border-danger-border bg-danger-bg px-3.5 py-2.5 text-xs font-semibold text-danger-ink"
              >
                {actionError}
              </div>
            )}

            <dl className="space-y-3 text-xs sm:text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <div>
                  <dt className="sr-only">Tanggal</dt>
                  <dd className="font-semibold text-primary">{dateDisplay}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <div>
                  <dt className="sr-only">Waktu</dt>
                  <dd className="font-medium text-secondary tabular-nums">
                    {timeLabel}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Globe
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                  aria-hidden="true"
                />
                <div>
                  <dt className="sr-only">Zona waktu</dt>
                  <dd className="text-muted">Zona waktu: {tz}</dd>
                </div>
              </div>

              {event.location && (
                <div className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="sr-only">Lokasi</dt>
                    <dd className="text-secondary break-words">
                      {event.location}
                    </dd>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2.5">
                <Bell
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                  aria-hidden="true"
                />
                <div>
                  <dt className="sr-only">Pengingat</dt>
                  <dd className="text-muted">
                    {formatReminderLabel(event.reminderMinutes)}
                  </dd>
                </div>
              </div>
            </dl>

            {event.tags.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  Tag
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {event.tags.map((tag) => (
                    <TagBadge key={tag.id} tag={tag} size="md" />
                  ))}
                </div>
              </div>
            )}

            {event.description && (
              <div className="space-y-1.5 rounded-ds-md border border-border-subtle bg-surface-subtle/60 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  Deskripsi
                </p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-primary">
                  {event.description}
                </p>
              </div>
            )}

            {/* Aksi Buat Logbook (khusus jadwal selesai) */}
            {event.status === 'DONE' && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-ds-md border border-success-border bg-success-bg p-3.5">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-success-ink">
                    Jadwal telah selesai
                  </p>
                  <p className="mt-0.5 text-[11px] text-success-ink/90">
                    Jadikan draft logbook harian (dapat ditinjau sebelum disimpan).
                  </p>
                </div>
                <Button
                  type="button"
                  variant="emerald"
                  size="sm"
                  disabled={isBusy}
                  onClick={handleCreateLogbookDraft}
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Buat Logbook</span>
                </Button>
              </div>
            )}
          </div>

          {/* Aksi status, edit & hapus */}
          <div className="space-y-3 border-t border-border-subtle bg-card px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              {event.status !== 'DONE' && (
                <Button
                  type="button"
                  variant="emerald"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => void handleStatusChange('DONE')}
                >
                  {statusMutation.isPending ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Tandai Selesai</span>
                </Button>
              )}

              {event.status !== 'CANCELLED' && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => void handleStatusChange('CANCELLED')}
                >
                  <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Batalkan Jadwal</span>
                </Button>
              )}

              {(event.status === 'DONE' || event.status === 'CANCELLED') && (
                <Button
                  type="button"
                  variant="soft-periwinkle"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => void handleStatusChange('SCHEDULED')}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kembalikan ke Terjadwal</span>
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="danger-soft"
                size="sm"
                disabled={isBusy}
                onClick={() => setIsDeleteConfirmOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hapus</span>
              </Button>

              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={isBusy}
                onClick={() => onEdit(event)}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit Jadwal</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isDeleteConfirmOpen}
        title="Hapus Jadwal Kegiatan?"
        message={`Jadwal "${event.title}" akan dihapus permanen. Logbook dan master tag Anda tetap aman.`}
        confirmText="Ya, Hapus"
        cancelText="Batal"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setIsDeleteConfirmOpen(false)}
      />
    </>
  );
}
