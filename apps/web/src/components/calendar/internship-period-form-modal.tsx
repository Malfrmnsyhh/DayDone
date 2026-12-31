import {
  createInternshipPeriodSchema,
  DEFAULT_INTERNSHIP_WORKDAYS,
  getErrorMessage,
  MAX_CALENDAR_INSTITUTION_LENGTH,
  MAX_CALENDAR_PERIOD_NAME_LENGTH,
  type CreateInternshipPeriodDto,
  type InternshipPeriod,
} from '@daydone/shared';
import { Loader2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../../api/api-error.js';
import { cn } from '../../lib/cn.js';
import { getTodayLocalDateString } from '../../lib/date.js';
import { Button } from '../ui/button.js';
import { WORKDAY_OPTIONS } from './calendar-status-meta.js';

interface InternshipPeriodFormModalProps {
  isOpen: boolean;
  editingPeriod: InternshipPeriod | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (dto: CreateInternshipPeriodDto) => Promise<void>;
}

export function InternshipPeriodFormModal({
  isOpen,
  editingPeriod,
  isSubmitting,
  onClose,
  onSubmit,
}: InternshipPeriodFormModalProps) {
  const titleId = useId();
  const nameId = useId();
  const institutionId = useId();
  const startDateId = useId();
  const endDateId = useId();
  const targetId = useId();
  const activeId = useId();

  const today = getTodayLocalDateString();
  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [workdays, setWorkdays] = useState<number[]>([
    ...DEFAULT_INTERNSHIP_WORKDAYS,
  ]);
  const [targetLogCountText, setTargetLogCountText] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const submittingRef = useRef(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (editingPeriod) {
      setName(editingPeriod.name);
      setInstitution(editingPeriod.institution ?? '');
      setStartDate(editingPeriod.startDate);
      setEndDate(editingPeriod.endDate);
      setWorkdays([...editingPeriod.workdays]);
      setTargetLogCountText(
        editingPeriod.targetLogCount !== null
          ? String(editingPeriod.targetLogCount)
          : '',
      );
      setIsActive(editingPeriod.isActive);
    } else {
      setName('');
      setInstitution('');
      setStartDate(today);
      setEndDate(today);
      setWorkdays([...DEFAULT_INTERNSHIP_WORKDAYS]);
      setTargetLogCountText('');
      setIsActive(true);
    }
    setFormError(null);
    nameInputRef.current?.focus();
  }, [isOpen, editingPeriod, today]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const toggleWorkday = (day: number) => {
    setFormError(null);
    setWorkdays((prev) =>
      prev.includes(day) ? prev.filter((item) => item !== day) : [...prev, day],
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current || isSubmitting) return;

    setFormError(null);

    const trimmedTarget = targetLogCountText.trim();
    let parsedTarget: number | null = null;
    if (trimmedTarget.length > 0) {
      const asNum = Number(trimmedTarget);
      if (!Number.isInteger(asNum) || asNum <= 0) {
        setFormError('Target logbook harus berupa bilangan bulat positif.');
        return;
      }
      parsedTarget = asNum;
    }

    const parsed = createInternshipPeriodSchema.safeParse({
      name,
      institution: institution.trim() ? institution.trim() : null,
      startDate,
      endDate,
      workdays,
      targetLogCount: parsedTarget,
      isActive,
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setFormError(firstIssue?.message || 'Periksa kembali data periode magang.');
      return;
    }

    submittingRef.current = true;
    try {
      await onSubmit(parsed.data);
      onClose();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setFormError(getErrorMessage(err.code, err.message));
      } else if (err instanceof Error && err.message) {
        setFormError(err.message);
      } else {
        setFormError('Gagal menyimpan periode magang.');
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
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overscroll-contain"
    >
      <div className="dd-overlay-elevated max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-hero border border-border-default bg-card p-6 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id={titleId}
              className="font-display text-lg font-bold text-primary"
            >
              {editingPeriod ? 'Ubah Periode Magang' : 'Tambah Periode Magang'}
            </h3>
            <p className="mt-1 text-xs text-muted">
              Atur rentang tanggal dan hari kerja rutin agar perhitungan hari kosong,
              progress, dan streak sesuai jadwal magang Anda.
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Tutup form periode magang"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-surface-subtle text-muted transition hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor={nameId}
              className="block text-xs font-semibold text-primary"
            >
              Nama Periode <span className="text-danger-solid">*</span>
            </label>
            <input
              ref={nameInputRef}
              id={nameId}
              type="text"
              required
              maxLength={MAX_CALENDAR_PERIOD_NAME_LENGTH}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Magang Semester 7"
              className="w-full rounded-ds-sm border border-border-default bg-card px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={institutionId}
              className="block text-xs font-semibold text-primary"
            >
              Institusi / Perusahaan{' '}
              <span className="font-normal text-muted">(opsional)</span>
            </label>
            <input
              id={institutionId}
              type="text"
              maxLength={MAX_CALENDAR_INSTITUTION_LENGTH}
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Contoh: PT Teknologi Nusantara"
              className="w-full rounded-ds-sm border border-border-default bg-card px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor={startDateId}
                className="block text-xs font-semibold text-primary"
              >
                Tanggal Mulai <span className="text-danger-solid">*</span>
              </label>
              <input
                id={startDateId}
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-ds-sm border border-border-default bg-card px-3.5 py-2.5 text-sm text-primary focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor={endDateId}
                className="block text-xs font-semibold text-primary"
              >
                Tanggal Selesai <span className="text-danger-solid">*</span>
              </label>
              <input
                id={endDateId}
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-ds-sm border border-border-default bg-card px-3.5 py-2.5 text-sm text-primary focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
              />
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-primary">
              Hari Kerja Rutin <span className="text-danger-solid">*</span>
            </legend>
            <div className="grid grid-cols-7 gap-1.5">
              {WORKDAY_OPTIONS.map((opt) => {
                const selected = workdays.includes(opt.day);
                return (
                  <button
                    key={opt.day}
                    type="button"
                    aria-pressed={selected}
                    aria-label={opt.fullLabel}
                    onClick={() => toggleWorkday(opt.day)}
                    className={cn(
                      'inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-ds-sm border text-xs font-semibold transition focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent',
                      selected
                        ? 'border-selected-border bg-selected-bg text-selected-ink'
                        : 'border-border-default bg-surface-subtle text-secondary hover:text-primary',
                    )}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <label
              htmlFor={targetId}
              className="block text-xs font-semibold text-primary"
            >
              Target Jumlah Logbook{' '}
              <span className="font-normal text-muted">(opsional)</span>
            </label>
            <input
              id={targetId}
              type="number"
              min={1}
              max={1000}
              step={1}
              inputMode="numeric"
              value={targetLogCountText}
              onChange={(e) => setTargetLogCountText(e.target.value)}
              placeholder="Contoh: 60"
              className="w-full rounded-ds-sm border border-border-default bg-card px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-hidden focus:ring-2 focus:ring-accent/25"
            />
          </div>

          <label
            htmlFor={activeId}
            className="flex cursor-pointer items-start gap-2.5 rounded-ds-sm border border-border-subtle bg-surface-subtle/60 p-3 text-xs text-primary"
          >
            <input
              id={activeId}
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border-default accent-accent"
            />
            <span>
              <strong className="block font-semibold">Jadikan periode aktif</strong>
              <span className="text-muted">
                Hanya satu periode yang aktif pada satu waktu. Periode aktif lainnya
                akan dinonaktifkan otomatis.
              </span>
            </span>
          </label>

          {formError && (
            <p
              role="alert"
              className="rounded-ds-xs border border-danger-border bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-ink"
            >
              {formError}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="dark"
              size="sm"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Menyimpan...</span>
                </>
              ) : editingPeriod ? (
                <span>Simpan Perubahan</span>
              ) : (
                <span>Simpan Periode</span>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
