import {
  getErrorMessage,
  type CreateInternshipPeriodDto,
  type InternshipPeriod,
} from '@daydone/shared';
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  useCalendarPeriods,
  useCreateCalendarPeriod,
  useDeleteCalendarPeriod,
  useUpdateCalendarPeriod,
} from '../../api/calendar.js';
import { ApiError } from '../../api/api-error.js';
import { formatShortDateIndonesian } from '../../lib/date.js';
import { ConfirmModal } from '../common/confirm-modal.js';
import { Badge } from '../ui/badge.js';
import { Button } from '../ui/button.js';
import { Card } from '../ui/card.js';
import { formatWorkdaysSummary } from './calendar-status-meta.js';
import { InternshipPeriodFormModal } from './internship-period-form-modal.js';

export function InternshipCalendarSection() {
  const {
    data: periods,
    isLoading,
    isError,
    refetch,
  } = useCalendarPeriods();
  const createMutation = useCreateCalendarPeriod();
  const updateMutation = useUpdateCalendarPeriod();
  const deleteMutation = useDeleteCalendarPeriod();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<InternshipPeriod | null>(
    null,
  );
  const [deletingPeriod, setDeletingPeriod] = useState<InternshipPeriod | null>(
    null,
  );
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const periodList = Array.isArray(periods) ? periods : [];

  const handleOpenCreate = () => {
    setActionFeedback(null);
    setEditingPeriod(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (period: InternshipPeriod) => {
    setActionFeedback(null);
    setEditingPeriod(period);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (dto: CreateInternshipPeriodDto) => {
    setActionFeedback(null);
    if (editingPeriod) {
      await updateMutation.mutateAsync({ id: editingPeriod.id, dto });
      setActionFeedback({
        type: 'success',
        text: `Periode "${dto.name}" berhasil diperbarui.`,
      });
    } else {
      await createMutation.mutateAsync(dto);
      setActionFeedback({
        type: 'success',
        text: `Periode "${dto.name}" berhasil ditambahkan.`,
      });
    }
  };

  const handleActivate = async (period: InternshipPeriod) => {
    if (activatingId || updateMutation.isPending) return;
    setActionFeedback(null);
    setActivatingId(period.id);
    try {
      await updateMutation.mutateAsync({
        id: period.id,
        dto: { isActive: true },
      });
      setActionFeedback({
        type: 'success',
        text: `Periode "${period.name}" kini menjadi periode aktif.`,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof ApiError
          ? getErrorMessage(err.code, err.message)
          : err instanceof Error
            ? err.message
            : 'Gagal mengaktifkan periode magang.';
      setActionFeedback({ type: 'error', text: msg });
    } finally {
      setActivatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingPeriod || deleteMutation.isPending) return;
    setActionFeedback(null);
    try {
      await deleteMutation.mutateAsync(deletingPeriod.id);
      setActionFeedback({
        type: 'success',
        text: `Periode "${deletingPeriod.name}" berhasil dihapus.`,
      });
      setDeletingPeriod(null);
    } catch (err: unknown) {
      const msg =
        err instanceof ApiError
          ? getErrorMessage(err.code, err.message)
          : err instanceof Error
            ? err.message
            : 'Gagal menghapus periode magang.';
      setActionFeedback({ type: 'error', text: msg });
      setDeletingPeriod(null);
    }
  };

  return (
    <section aria-labelledby="internship-calendar-heading">
      <Card variant="white" radius="bento" className="space-y-4 p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
              <CalendarDays className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>Kalender Magang</span>
            </div>
            <h2
              id="internship-calendar-heading"
              className="mt-1 font-display text-base font-bold text-primary"
            >
              Periode Magang &amp; Hari Kerja Rutin
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted sm:text-sm">
              Tetapkan periode aktif dan hari kerja rutin agar hari libur, cuti, sakit,
              izin, WFH, dan hari kerja tambahan dihitung akurat pada Beranda serta Rekap.
            </p>
          </div>

          <Button
            variant="dark"
            size="sm"
            onClick={handleOpenCreate}
            className="shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Periode</span>
          </Button>
        </div>

        {actionFeedback && (
          <p
            role={actionFeedback.type === 'error' ? 'alert' : 'status'}
            className={
              actionFeedback.type === 'error'
                ? 'rounded-ds-xs border border-danger-border bg-danger-bg px-3.5 py-2 text-xs font-semibold text-danger-ink'
                : 'rounded-ds-xs border border-success-border bg-success-bg px-3.5 py-2 text-xs font-semibold text-success-ink'
            }
          >
            {actionFeedback.text}
          </p>
        )}

        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-ds-md border border-border-subtle bg-surface-subtle/60 px-4 py-4 text-xs text-muted"
          >
            <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
            <span>Memuat periode magang...</span>
          </div>
        )}

        {isError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-ds-md border border-danger-border bg-danger-bg px-4 py-3 text-xs font-semibold text-danger-ink"
          >
            <span>Gagal memuat daftar periode magang.</span>
            <Button variant="danger" size="sm" onClick={() => refetch()}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Muat Ulang</span>
            </Button>
          </div>
        )}

        {!isLoading && !isError && periodList.length === 0 && (
          <div className="rounded-ds-md border border-dashed border-border-default bg-surface-subtle/50 p-5 text-sm">
            <p className="font-display text-sm font-bold text-primary">
              Belum ada periode magang yang diatur
            </p>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
              Saat belum ada periode aktif, DayDone otomatis memakai jadwal bawaan
              Senin–Jumat. Tambahkan periode magang untuk menandai hari libur, cuti,
              sakit, izin, WFH, dan hari kerja tambahan di halaman Rekap.
            </p>
          </div>
        )}

        {!isLoading && !isError && periodList.length > 0 && (
          <ul
            aria-label="Daftar periode magang"
            className="space-y-3"
          >
            {periodList.map((period) => (
              <li
                key={period.id}
                className="flex flex-col gap-3 rounded-ds-md border border-border-subtle bg-surface-subtle/40 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-primary">
                      {period.name}
                    </span>
                    {period.isActive ? (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>Aktif</span>
                      </Badge>
                    ) : (
                      <Badge variant="neutral">Riwayat</Badge>
                    )}
                  </div>

                  {period.institution && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-secondary">
                      <Building2
                        className="h-3.5 w-3.5 shrink-0 text-muted"
                        aria-hidden="true"
                      />
                      <span>{period.institution}</span>
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    <span className="tabular-nums">
                      {formatShortDateIndonesian(period.startDate)} –{' '}
                      {formatShortDateIndonesian(period.endDate)}
                    </span>
                    <span>· Hari kerja: {formatWorkdaysSummary(period.workdays)}</span>
                    {period.targetLogCount !== null && (
                      <span className="tabular-nums">
                        · Target: {period.targetLogCount} logbook
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  {!period.isActive && (
                    <Button
                      variant="soft-periwinkle"
                      size="sm"
                      disabled={activatingId !== null || updateMutation.isPending}
                      onClick={() => handleActivate(period)}
                    >
                      {activatingId === period.id ? (
                        <>
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                          <span>Mengaktifkan...</span>
                        </>
                      ) : (
                        <span>Aktifkan</span>
                      )}
                    </Button>
                  )}

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleOpenEdit(period)}
                    aria-label={`Ubah periode ${period.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ubah</span>
                  </Button>

                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setDeletingPeriod(period)}
                    aria-label={`Hapus periode ${period.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hapus</span>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <InternshipPeriodFormModal
        isOpen={isFormOpen}
        editingPeriod={editingPeriod}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <ConfirmModal
        isOpen={Boolean(deletingPeriod)}
        title="Hapus Periode Magang?"
        message={
          deletingPeriod
            ? `Periode "${deletingPeriod.name}" beserta seluruh status khusus tanggal di dalamnya akan dihapus. Catatan logbook Anda tetap utuh.`
            : ''
        }
        confirmText="Hapus Periode"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeletingPeriod(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
