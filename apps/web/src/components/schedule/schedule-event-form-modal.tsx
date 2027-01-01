import {
  createScheduleEventSchema,
  DEFAULT_SCHEDULE_TIMEZONE,
  getErrorMessage,
  MAX_SCHEDULE_DESCRIPTION_LENGTH,
  MAX_SCHEDULE_LOCATION_LENGTH,
  MAX_SCHEDULE_TAGS_PER_EVENT,
  MAX_SCHEDULE_TITLE_LENGTH,
  SCHEDULE_EVENT_STATUSES,
  updateScheduleEventSchema,
  type CreateScheduleEventDto,
  type ScheduleEvent,
  type ScheduleEventStatus,
  type TagItem,
  type UpdateScheduleEventDto,
} from '@daydone/shared';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { ApiError } from '../../api/api-error.js';
import {
  useCreateScheduleEvent,
  useUpdateScheduleEvent,
  useUpdateScheduleEventStatus,
} from '../../api/schedule.js';
import { cn } from '../../lib/cn.js';
import {
  buildAllDayIsoBounds,
  extractAllDayInclusiveDates,
  formatEventTimeRange,
  isoToZonedParts,
  resolveScheduleTimeZone,
  zonedWallTimeToIso,
} from '../../lib/schedule-date.js';
import { TagPickerChip } from '../tags/tag-picker-chip.js';
import { Button } from '../ui/button.js';
import { detectScheduleConflicts } from './schedule-layout.js';
import {
  SCHEDULE_REMINDER_OPTIONS,
  SCHEDULE_STATUS_META,
} from './schedule-style.js';

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface ScheduleEventFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialEvent?: ScheduleEvent | null;
  initialDate: string;
  initialStartTime?: string;
  initialEndTime?: string;
  defaultTimeZone?: string;
  tags: readonly TagItem[];
  existingEvents: readonly ScheduleEvent[];
  onClose: () => void;
  onSaved?: (event: ScheduleEvent) => void;
}

interface FormFieldErrors {
  title?: string;
  time?: string;
  location?: string;
  description?: string;
}

function sameStringArray(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, idx) => item === b[idx]);
}

function reminderToSelectValue(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return 'none';
  return String(minutes);
}

function selectValueToReminder(value: string): number | null {
  if (!value || value === 'none') return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function ScheduleEventFormModal({
  isOpen,
  mode,
  initialEvent = null,
  initialDate,
  initialStartTime = '09:00',
  initialEndTime = '10:00',
  defaultTimeZone = DEFAULT_SCHEDULE_TIMEZONE,
  tags,
  existingEvents,
  onClose,
  onSaved,
}: ScheduleEventFormModalProps) {
  const titleHeadingId = useId();
  const titleInputId = useId();
  const titleErrorId = useId();
  const allDayId = useId();
  const startDateId = useId();
  const startTimeId = useId();
  const endDateId = useId();
  const endTimeId = useId();
  const timeErrorId = useId();
  const locationId = useId();
  const descId = useId();
  const reminderId = useId();

  const dialogRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const submittingRef = useRef(false);

  const createMutation = useCreateScheduleEvent();
  const updateMutation = useUpdateScheduleEvent();
  const updateStatusMutation = useUpdateScheduleEventStatus();

  const isBusy =
    createMutation.isPending ||
    updateMutation.isPending ||
    updateStatusMutation.isPending;

  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialStartTime);
  const [endDate, setEndDate] = useState(initialDate);
  const [endTime, setEndTime] = useState(initialEndTime);
  const [allDay, setAllDay] = useState(false);
  const [timezone, setTimezone] = useState(defaultTimeZone);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [reminderValue, setReminderValue] = useState('none');
  const [status, setStatus] = useState<ScheduleEventStatus>('SCHEDULED');

  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<ScheduleEvent[]>([]);

  // Inisialisasi nilai form saat modal dibuka
  useEffect(() => {
    if (!isOpen) return;

    setFieldErrors({});
    setApiError(null);
    setConflicts([]);

    if (mode === 'edit' && initialEvent) {
      const tz = resolveScheduleTimeZone(initialEvent.timezone);
      setTitle(initialEvent.title);
      setAllDay(initialEvent.allDay);
      setTimezone(tz);
      setTagIds(initialEvent.tags.map((t) => t.id));
      setLocation(initialEvent.location ?? '');
      setDescription(initialEvent.description ?? '');
      setReminderValue(reminderToSelectValue(initialEvent.reminderMinutes));
      setStatus(initialEvent.status);

      if (initialEvent.allDay) {
        const inclusive = extractAllDayInclusiveDates(
          initialEvent.startAt,
          initialEvent.endAt,
          tz,
        );
        setStartDate(inclusive.startDate);
        setEndDate(inclusive.endDate);
        setStartTime('09:00');
        setEndTime('10:00');
      } else {
        const startParts = isoToZonedParts(initialEvent.startAt, tz);
        const endParts = isoToZonedParts(initialEvent.endAt, tz);
        setStartDate(startParts.date);
        setStartTime(startParts.time);
        setEndDate(endParts.date);
        setEndTime(endParts.time);
      }
      return;
    }

    setTitle('');
    setStartDate(initialDate);
    setStartTime(initialStartTime);
    setEndDate(initialDate);
    setEndTime(initialEndTime);
    setAllDay(false);
    setTimezone(resolveScheduleTimeZone(defaultTimeZone));
    setTagIds([]);
    setLocation('');
    setDescription('');
    setReminderValue('none');
    setStatus('SCHEDULED');
  }, [
    isOpen,
    mode,
    initialEvent,
    initialDate,
    initialStartTime,
    initialEndTime,
    defaultTimeZone,
  ]);

  // Kelola fokus awal dan pengembalian fokus saat modal dibuka/ditutup
  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    titleInputRef.current?.focus();

    return () => {
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  // Escape & focus trap Tab / Shift+Tab
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isBusy) {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isBusy, onClose]);

  if (!isOpen) return null;

  const isTagFull = tagIds.length >= MAX_SCHEDULE_TAGS_PER_EVENT;
  const selectedTagSet = new Set(tagIds);

  const toggleTag = (id: string) => {
    if (selectedTagSet.has(id)) {
      setTagIds((prev) => prev.filter((item) => item !== id));
      return;
    }
    if (isTagFull) return;
    setTagIds((prev) => [...prev, id]);
  };

  const resetTimeFeedback = () => {
    setFieldErrors((prev) => ({ ...prev, time: undefined }));
    setConflicts([]);
  };

  const buildCandidatePayload = (): {
    payload?: CreateScheduleEventDto;
    errors?: FormFieldErrors;
  } => {
    const tz = resolveScheduleTimeZone(timezone);

    if (!startDate || !endDate) {
      return { errors: { time: 'Tanggal mulai dan selesai wajib diisi.' } };
    }

    if (allDay && endDate < startDate) {
      return {
        errors: {
          time: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.',
        },
      };
    }

    const bounds = allDay
      ? buildAllDayIsoBounds(startDate, endDate, tz)
      : {
          startAt: zonedWallTimeToIso(startDate, startTime || '00:00', tz),
          endAt: zonedWallTimeToIso(endDate, endTime || '00:00', tz),
        };

    const rawCandidate = {
      title,
      description: description.trim() ? description : null,
      location: location.trim() ? location : null,
      startAt: bounds.startAt,
      endAt: bounds.endAt,
      timezone: tz,
      allDay,
      tagIds,
      reminderMinutes: selectValueToReminder(reminderValue),
    };

    const parsed = createScheduleEventSchema.safeParse(rawCandidate);
    if (!parsed.success) {
      const nextErrors: FormFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'title' && !nextErrors.title) {
          nextErrors.title = issue.message;
        } else if ((key === 'startAt' || key === 'endAt') && !nextErrors.time) {
          nextErrors.time = issue.message;
        } else if (key === 'location' && !nextErrors.location) {
          nextErrors.location = issue.message;
        } else if (key === 'description' && !nextErrors.description) {
          nextErrors.description = issue.message;
        }
      }
      if (Object.keys(nextErrors).length === 0) {
        nextErrors.title =
          parsed.error.issues[0]?.message ?? 'Periksa kembali isian jadwal.';
      }
      return { errors: nextErrors };
    }

    return { payload: parsed.data };
  };

  const executeSave = async (bypassConflictWarning: boolean) => {
    if (submittingRef.current || isBusy) return;
    setApiError(null);

    const { payload, errors } = buildCandidatePayload();
    if (errors || !payload) {
      setFieldErrors(errors ?? {});
      if (errors?.title) {
        titleInputRef.current?.focus();
      }
      return;
    }
    setFieldErrors({});

    // Deteksi konflik jadwal aktif (jadwal batal tidak dianggap konflik)
    if (!bypassConflictWarning) {
      const foundConflicts = detectScheduleConflicts(
        {
          startAt: payload.startAt,
          endAt: payload.endAt,
          excludeEventId:
            mode === 'edit' && initialEvent ? initialEvent.id : undefined,
        },
        existingEvents,
      );
      if (foundConflicts.length > 0) {
        setConflicts(foundConflicts);
        return;
      }
    }

    submittingRef.current = true;
    try {
      if (mode === 'create') {
        const created = await createMutation.mutateAsync(payload);
        onSaved?.(created);
        onClose();
        return;
      }

      if (!initialEvent) return;

      // Mode edit: bedakan perubahan field jadwal (PATCH /:id) vs status (PATCH /:id/status)
      const diffDto: UpdateScheduleEventDto = {};
      if (payload.title !== initialEvent.title) diffDto.title = payload.title;
      if ((payload.description ?? null) !== initialEvent.description) {
        diffDto.description = payload.description ?? null;
      }
      if ((payload.location ?? null) !== initialEvent.location) {
        diffDto.location = payload.location ?? null;
      }
      if (Date.parse(payload.startAt) !== Date.parse(initialEvent.startAt)) {
        diffDto.startAt = payload.startAt;
      }
      if (Date.parse(payload.endAt) !== Date.parse(initialEvent.endAt)) {
        diffDto.endAt = payload.endAt;
      }
      if (payload.timezone !== initialEvent.timezone) {
        diffDto.timezone = payload.timezone;
      }
      if (payload.allDay !== initialEvent.allDay) {
        diffDto.allDay = payload.allDay;
      }
      if (
        (payload.reminderMinutes ?? null) !== initialEvent.reminderMinutes
      ) {
        diffDto.reminderMinutes = payload.reminderMinutes ?? null;
      }
      const prevTagIds = initialEvent.tags.map((t) => t.id);
      if (!sameStringArray(payload.tagIds, prevTagIds)) {
        diffDto.tagIds = payload.tagIds;
      }

      const hasFieldChanges = Object.keys(diffDto).length > 0;
      const hasStatusChange = status !== initialEvent.status;

      let latest: ScheduleEvent = initialEvent;

      if (hasFieldChanges) {
        const validatedPatch = updateScheduleEventSchema.safeParse(diffDto);
        if (!validatedPatch.success) {
          setApiError(
            validatedPatch.error.issues[0]?.message ??
              'Perubahan jadwal tidak valid.',
          );
          return;
        }
        latest = await updateMutation.mutateAsync({
          id: initialEvent.id,
          dto: validatedPatch.data,
        });
      }

      if (hasStatusChange) {
        latest = await updateStatusMutation.mutateAsync({
          id: initialEvent.id,
          dto: { status },
        });
      }

      onSaved?.(latest);
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setApiError(getErrorMessage(err.code, err.message));
      } else if (err instanceof Error && err.message) {
        setApiError(err.message);
      } else {
        setApiError('Gagal menyimpan jadwal. Silakan coba kembali.');
      }
    } finally {
      submittingRef.current = false;
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void executeSave(false);
  };

  const customReminderOption =
    reminderValue !== 'none' &&
    !SCHEDULE_REMINDER_OPTIONS.some((opt) => opt.value === reminderValue)
      ? { value: reminderValue, label: `${reminderValue} menit sebelumnya` }
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleHeadingId}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isBusy) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs overscroll-contain sm:items-center sm:p-4"
    >
      <div
        ref={dialogRef}
        className="dd-overlay-elevated flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-hero border border-border-default bg-card sm:h-auto sm:max-h-[90dvh] sm:max-w-xl sm:rounded-hero"
      >
        {/* Header modal */}
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold text-accent">
              {mode === 'edit' ? 'Perbarui Agenda' : 'Agenda Baru'}
            </p>
            <h2
              id={titleHeadingId}
              className="font-display text-lg font-bold text-primary"
            >
              {mode === 'edit' ? 'Ubah Jadwal Kegiatan' : 'Tambah Jadwal Kegiatan'}
            </h2>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            aria-label="Tutup form jadwal"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-surface-subtle text-muted transition hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Konten form scrollable */}
        <form
          id="schedule-event-form"
          onSubmit={handleSubmit}
          noValidate
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6"
        >
          {apiError && (
            <div
              role="alert"
              className="rounded-ds-md border border-danger-border bg-danger-bg px-4 py-3 text-xs font-semibold text-danger-ink"
            >
              {apiError}
            </div>
          )}

          {/* Peringatan konflik jadwal aktif dengan konfirmasi tetap simpan */}
          {conflicts.length > 0 && (
            <div
              role="alert"
              className="space-y-3 rounded-ds-md border border-warning-border bg-warning-bg p-4 text-xs text-warning-ink"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-warning-solid"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-bold">
                    Jadwal bertabrakan dengan {conflicts.length} jadwal aktif lain
                  </p>
                  <p className="leading-relaxed opacity-90">
                    Anda tetap boleh menyimpan jadwal yang tumpang tindih setelah
                    konfirmasi:
                  </p>
                  <ul className="list-disc space-y-0.5 pl-4 font-semibold">
                    {conflicts.map((c) => (
                      <li key={c.id}>
                        {c.title} ({formatEventTimeRange(c, timezone)})
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => setConflicts([])}
                >
                  Ubah Waktu
                </Button>
                <Button
                  type="button"
                  variant="warning"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => void executeSave(true)}
                >
                  {isBusy ? 'Menyimpan...' : 'Tetap Simpan Jadwal'}
                </Button>
              </div>
            </div>
          )}

          {/* Judul kegiatan */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={titleInputId}
                className="text-xs font-bold text-secondary"
              >
                Judul Kegiatan <span aria-hidden="true">*</span>
              </label>
              <span className="text-[11px] text-muted tabular-nums">
                {title.length}/{MAX_SCHEDULE_TITLE_LENGTH}
              </span>
            </div>
            <input
              ref={titleInputRef}
              id={titleInputId}
              name="title"
              type="text"
              required
              maxLength={MAX_SCHEDULE_TITLE_LENGTH}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) {
                  setFieldErrors((prev) => ({ ...prev, title: undefined }));
                }
              }}
              aria-invalid={fieldErrors.title ? 'true' : 'false'}
              aria-describedby={fieldErrors.title ? titleErrorId : undefined}
              placeholder="Contoh: Daily Standup Tim Backend"
              className={cn(
                'min-h-[44px] w-full rounded-ds-sm border bg-card px-3.5 py-2 text-sm text-primary placeholder:text-muted focus:outline-hidden focus:ring-2',
                fieldErrors.title
                  ? 'border-danger-solid focus:ring-danger-solid/25'
                  : 'border-border-default focus:border-accent focus:ring-accent/25',
              )}
            />
            {fieldErrors.title && (
              <p
                id={titleErrorId}
                className="text-xs font-semibold text-danger-ink"
              >
                {fieldErrors.title}
              </p>
            )}
          </div>

          {/* Toggle Sepanjang hari */}
          <div className="flex items-center justify-between gap-3 rounded-ds-sm border border-border-subtle bg-surface-subtle/60 px-3.5 py-2.5">
            <label
              htmlFor={allDayId}
              className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-primary"
            >
              <input
                id={allDayId}
                type="checkbox"
                checked={allDay}
                onChange={(e) => {
                  setAllDay(e.target.checked);
                  resetTimeFeedback();
                }}
                className="h-4 w-4 rounded accent-accent"
              />
              <span>Sepanjang hari</span>
            </label>
            <span className="text-[11px] font-medium text-muted">
              Zona waktu: {timezone}
            </span>
          </div>

          {/* Tanggal & Jam Mulai / Selesai */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold text-secondary">
              Waktu Pelaksanaan
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor={startDateId}
                  className="block text-[11px] font-semibold text-muted"
                >
                  Tanggal Mulai
                </label>
                <input
                  id={startDateId}
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    setStartDate(nextStart);
                    if (endDate < nextStart) setEndDate(nextStart);
                    resetTimeFeedback();
                  }}
                  aria-invalid={fieldErrors.time ? 'true' : 'false'}
                  aria-describedby={fieldErrors.time ? timeErrorId : undefined}
                  className="min-h-[44px] w-full rounded-ds-sm border border-border-default bg-card px-3 py-2 text-sm text-primary tabular-nums focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
                />
              </div>

              {!allDay && (
                <div className="space-y-1">
                  <label
                    htmlFor={startTimeId}
                    className="block text-[11px] font-semibold text-muted"
                  >
                    Jam Mulai
                  </label>
                  <input
                    id={startTimeId}
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      resetTimeFeedback();
                    }}
                    aria-invalid={fieldErrors.time ? 'true' : 'false'}
                    aria-describedby={fieldErrors.time ? timeErrorId : undefined}
                    className="min-h-[44px] w-full rounded-ds-sm border border-border-default bg-card px-3 py-2 text-sm text-primary tabular-nums focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label
                  htmlFor={endDateId}
                  className="block text-[11px] font-semibold text-muted"
                >
                  Tanggal Selesai
                </label>
                <input
                  id={endDateId}
                  type="date"
                  required
                  min={startDate}
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    resetTimeFeedback();
                  }}
                  aria-invalid={fieldErrors.time ? 'true' : 'false'}
                  aria-describedby={fieldErrors.time ? timeErrorId : undefined}
                  className="min-h-[44px] w-full rounded-ds-sm border border-border-default bg-card px-3 py-2 text-sm text-primary tabular-nums focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
                />
              </div>

              {!allDay && (
                <div className="space-y-1">
                  <label
                    htmlFor={endTimeId}
                    className="block text-[11px] font-semibold text-muted"
                  >
                    Jam Selesai
                  </label>
                  <input
                    id={endTimeId}
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      resetTimeFeedback();
                    }}
                    aria-invalid={fieldErrors.time ? 'true' : 'false'}
                    aria-describedby={fieldErrors.time ? timeErrorId : undefined}
                    className="min-h-[44px] w-full rounded-ds-sm border border-border-default bg-card px-3 py-2 text-sm text-primary tabular-nums focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
                  />
                </div>
              )}
            </div>

            {fieldErrors.time && (
              <p
                id={timeErrorId}
                className="text-xs font-semibold text-danger-ink"
              >
                {fieldErrors.time}
              </p>
            )}
          </fieldset>

          {/* Status (hanya saat mengedit) */}
          {mode === 'edit' && (
            <fieldset className="space-y-2">
              <legend className="text-xs font-bold text-secondary">
                Status Jadwal
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {SCHEDULE_EVENT_STATUSES.map((st) => {
                  const meta = SCHEDULE_STATUS_META[st];
                  const isActive = status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setStatus(st)}
                      className={cn(
                        'min-h-[42px] cursor-pointer rounded-ds-sm border px-3 py-2 text-xs font-semibold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                        isActive
                          ? 'border-selected-border bg-selected-bg text-selected-ink shadow-2xs'
                          : 'border-border-default bg-surface-subtle/60 text-primary hover:border-accent/60',
                      )}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {/* Tag Picker (maks. 10 tag jadwal) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-secondary">
                Tag Kegiatan{' '}
                <span className="font-normal text-muted">(opsional)</span>
              </span>
              <span className="text-[11px] font-semibold text-muted tabular-nums">
                {tagIds.length}/{MAX_SCHEDULE_TAGS_PER_EVENT} tag dipilih
              </span>
            </div>

            {tags.length === 0 ? (
              <p className="rounded-ds-sm border border-dashed border-border-default px-3.5 py-3 text-xs text-muted">
                Belum ada tag. Anda dapat membuat tag di menu Tag &amp; Kategori.
              </p>
            ) : (
              <div
                role="group"
                aria-label="Pilih tag jadwal"
                className="flex flex-wrap gap-2"
              >
                {tags.map((tag) => {
                  const selected = selectedTagSet.has(tag.id);
                  return (
                    <TagPickerChip
                      key={tag.id}
                      tag={tag}
                      selected={selected}
                      auto={false}
                      disabled={!selected && isTagFull}
                      onToggle={() => toggleTag(tag.id)}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Lokasi */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={locationId}
                className="text-xs font-bold text-secondary"
              >
                Lokasi <span className="font-normal text-muted">(opsional)</span>
              </label>
              <span className="text-[11px] text-muted tabular-nums">
                {location.length}/{MAX_SCHEDULE_LOCATION_LENGTH}
              </span>
            </div>
            <input
              id={locationId}
              name="location"
              type="text"
              maxLength={MAX_SCHEDULE_LOCATION_LENGTH}
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                if (fieldErrors.location) {
                  setFieldErrors((prev) => ({ ...prev, location: undefined }));
                }
              }}
              placeholder="Contoh: Google Meet / Ruang Rapat 2"
              className="min-h-[44px] w-full rounded-ds-sm border border-border-default bg-card px-3.5 py-2 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
            />
            {fieldErrors.location && (
              <p className="text-xs font-semibold text-danger-ink">
                {fieldErrors.location}
              </p>
            )}
          </div>

          {/* Deskripsi */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={descId}
                className="text-xs font-bold text-secondary"
              >
                Deskripsi{' '}
                <span className="font-normal text-muted">(opsional)</span>
              </label>
              <span className="text-[11px] text-muted tabular-nums">
                {description.length}/{MAX_SCHEDULE_DESCRIPTION_LENGTH}
              </span>
            </div>
            <textarea
              id={descId}
              name="description"
              rows={3}
              maxLength={MAX_SCHEDULE_DESCRIPTION_LENGTH}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (fieldErrors.description) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    description: undefined,
                  }));
                }
              }}
              placeholder="Catatan agenda, daftar pembahasan, atau target hasil kegiatan..."
              className="w-full rounded-ds-sm border border-border-default bg-card px-3.5 py-2.5 text-sm leading-relaxed text-primary placeholder:text-muted focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
            />
            {fieldErrors.description && (
              <p className="text-xs font-semibold text-danger-ink">
                {fieldErrors.description}
              </p>
            )}
          </div>

          {/* Pengingat */}
          <div className="space-y-1.5">
            <label
              htmlFor={reminderId}
              className="block text-xs font-bold text-secondary"
            >
              Pengingat
            </label>
            <select
              id={reminderId}
              name="reminderMinutes"
              value={reminderValue}
              onChange={(e) => setReminderValue(e.target.value)}
              className="min-h-[44px] w-full rounded-ds-sm border border-border-default bg-card px-3.5 py-2 text-sm text-primary focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
            >
              {SCHEDULE_REMINDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              {customReminderOption && (
                <option value={customReminderOption.value}>
                  {customReminderOption.label}
                </option>
              )}
            </select>
            <p className="text-[11px] text-muted">
              Nilai pengingat disimpan di jadwal; notifikasi aktif menyusul pada tahap
              berikutnya.
            </p>
          </div>
        </form>

        {/* Footer tombol aksi */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border-subtle bg-card px-5 py-4 sm:px-6">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isBusy}
            onClick={onClose}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form="schedule-event-form"
            variant="primary"
            size="sm"
            disabled={isBusy}
          >
            {isBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <span>{mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Jadwal'}</span>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
