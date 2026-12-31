import {
  CALENDAR_DAY_STATUS_TYPES,
  getErrorMessage,
  MAX_CALENDAR_NOTE_LENGTH,
  upsertCalendarDayStatusSchema,
  type CalendarDayStatus,
  type CalendarDayStatusType,
} from '@daydone/shared';
import { ArrowRight, Loader2, Trash2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/api-error.js';
import {
  useDeleteCalendarDayStatus,
  useUpsertCalendarDayStatus,
} from '../../api/calendar.js';
import { cn } from '../../lib/cn.js';
import { formatDateIndonesian } from '../../lib/date.js';
import { Button, buttonVariants } from '../ui/button.js';
import { CALENDAR_STATUS_VISUAL_META } from './calendar-status-meta.js';

interface CalendarDayStatusModalProps {
  date: string | null;
  periodId: string;
  existingStatus: CalendarDayStatus | null;
  hasLogbook: boolean;
  isFuture: boolean;
  onClose: () => void;
}

export function CalendarDayStatusModal({
  date,
  periodId,
  existingStatus,
  hasLogbook,
  isFuture,
  onClose,
}: CalendarDayStatusModalProps) {
  const titleId = useId();
  const noteId = useId();

  const upsertMutation = useUpsertCalendarDayStatus();
  const deleteMutation = useDeleteCalendarDayStatus();

  const [selectedStatus, setSelectedStatus] =
    useState<CalendarDayStatusType>('HOLIDAY');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const isBusy = upsertMutation.isPending || deleteMutation.isPending;

  useEffect(() => {
    if (!date) return;
    setSelectedStatus(existingStatus?.status ?? 'HOLIDAY');
    setNote(existingStatus?.note ?? '');
    setErrorMsg(null);
  }, [date, existingStatus]);

  useEffect(() => {
    if (!date) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isBusy) {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [date, isBusy, onClose]);

  if (!date) return null;

  const selectedMeta = CALENDAR_STATUS_VISUAL_META[selectedStatus];

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current || isBusy) return;

    setErrorMsg(null);
    const parsed = upsertCalendarDayStatusSchema.safeParse({
      status: selectedStatus,
      note: note.trim() ? note.trim() : null,
      periodId,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Data status tidak valid.');
      return;
    }

    submittingRef.current = true;
    try {
      await upsertMutation.mutateAsync({ date, dto: parsed.data });
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(getErrorMessage(err.code, err.message));
      } else if (err instanceof Error && err.message) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal menyimpan status tanggal.');
      }
    } finally {
      submittingRef.current = false;
    }
  };

  const handleDelete = async () => {
    if (!existingStatus || submittingRef.current || isBusy) return;
    setErrorMsg(null);
    submittingRef.current = true;
    try {
      await deleteMutation.mutateAsync(date);
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(getErrorMessage(err.code, err.message));
      } else if (err instanceof Error && err.message) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal menghapus status tanggal.');
      }
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isBusy) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overscroll-contain"
    >
      <div className="dd-overlay-elevated max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-hero border border-border-default bg-card p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-accent">
              Status Khusus Kalender
            </p>
            <h3
              id={titleId}
              className="mt-0.5 font-display text-lg font-bold text-primary"
            >
              {formatDateIndonesian(date)}
            </h3>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Tutup dialog status tanggal"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-surface-subtle text-muted transition hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Akses cepat logbook pada tanggal ini (tetap tersedia meski status tidak wajib) */}
        {!isFuture && (
          <div className="mt-4 flex items-center justify-between gap-2 rounded-ds-sm border border-border-subtle bg-surface-subtle/60 px-3.5 py-2.5 text-xs">
            <span className="font-medium text-secondary">
              {hasLogbook
                ? 'Logbook untuk tanggal ini sudah tercatat.'
                : 'Belum ada logbook pada tanggal ini.'}
            </span>
            <Link
              to={
                hasLogbook
                  ? `/logs?from=${date}&to=${date}&page=1`
                  : `/logs/new?date=${date}`
              }
              onClick={onClose}
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              <span>{hasLogbook ? 'Buka Logbook' : 'Tulis Logbook'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-4 space-y-4" noValidate>
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-primary">
              Pilih Status Hari
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {CALENDAR_DAY_STATUS_TYPES.map((statusKey) => {
                const meta = CALENDAR_STATUS_VISUAL_META[statusKey];
                const isSelected = selectedStatus === statusKey;
                return (
                  <button
                    key={statusKey}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedStatus(statusKey)}
                    className={cn(
                      'flex min-h-[42px] cursor-pointer items-center gap-2 rounded-ds-sm border px-3 py-2 text-left text-xs font-semibold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                      isSelected
                        ? 'border-selected-border bg-selected-bg text-selected-ink shadow-2xs'
                        : 'border-border-default bg-surface-subtle/60 text-primary hover:border-accent/60',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'h-2.5 w-2.5 shrink-0 rounded-full',
                        meta.dotClassName,
                      )}
                    />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] leading-relaxed text-muted">
              {selectedMeta.description}
            </p>
          </fieldset>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={noteId}
                className="text-xs font-semibold text-primary"
              >
                Catatan Singkat{' '}
                <span className="font-normal text-muted">(opsional)</span>
              </label>
              <span className="text-[11px] text-muted tabular-nums">
                {note.length}/{MAX_CALENDAR_NOTE_LENGTH}
              </span>
            </div>
            <textarea
              id={noteId}
              rows={2}
              maxLength={MAX_CALENDAR_NOTE_LENGTH}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Libur nasional / WFH koordinasi sprint"
              className="w-full rounded-ds-sm border border-border-default bg-card px-3 py-2 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
            />
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-ds-xs border border-danger-border bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-ink"
            >
              {errorMsg}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {existingStatus ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={isBusy}
                onClick={handleDelete}
              >
                {deleteMutation.isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus Status</span>
                  </>
                )}
              </Button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isBusy}
                onClick={onClose}
              >
                Tutup
              </Button>
              <Button type="submit" variant="dark" size="sm" disabled={isBusy}>
                {upsertMutation.isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <span>Simpan Status</span>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
