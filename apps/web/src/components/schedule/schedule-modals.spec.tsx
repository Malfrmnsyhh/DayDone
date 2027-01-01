import type { ScheduleEvent } from '@daydone/shared';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTag, res, stubApi } from '../../test/api-stub.js';
import { TestWrapper } from '../../test/test-utils.js';
import { ScheduleEventDetailModal } from './schedule-event-detail-modal.js';
import { ScheduleEventFormModal } from './schedule-event-form-modal.js';

const TAG_RAPAT = makeTag(1, {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Rapat',
  color: 'sky',
});
const TAG_BACKEND = makeTag(2, {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Backend',
  color: 'amber',
});

function makeScheduleEvent(overrides: Partial<ScheduleEvent> = {}): ScheduleEvent {
  return {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    title: 'Daily Standup',
    description: 'Sinkronisasi progres harian',
    location: 'Google Meet',
    startAt: '2027-01-05T09:00:00+07:00',
    endAt: '2027-01-05T10:00:00+07:00',
    timezone: 'Asia/Jakarta',
    allDay: false,
    status: 'SCHEDULED',
    reminderMinutes: 10,
    tags: [{ id: TAG_RAPAT.id, name: 'Rapat', slug: 'rapat', color: 'sky' }],
    createdAt: '2027-01-01T00:00:00.000Z',
    updatedAt: '2027-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('ScheduleEventFormModal & ScheduleEventDetailModal', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('memvalidasi judul wajib dan waktu selesai setelah mulai, serta mempertahankan input saat error API', async () => {
    const fetchMock = stubApi({
      'POST /schedule/events': () =>
        res(
          {
            statusCode: 404,
            code: 'SCHEDULE_TAG_NOT_FOUND',
            message: 'Satu atau lebih tag jadwal tidak ditemukan.',
          },
          404,
        ),
    });

    const onClose = vi.fn();

    render(
      <TestWrapper>
        <ScheduleEventFormModal
          isOpen
          mode="create"
          initialDate="2027-01-05"
          initialStartTime="09:00"
          initialEndTime="10:00"
          tags={[TAG_RAPAT, TAG_BACKEND]}
          existingEvents={[]}
          onClose={onClose}
        />
      </TestWrapper>,
    );

    // Submit kosong -> error judul wajib
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Jadwal' }));
    expect(await screen.findByText(/Judul jadwal wajib diisi/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    // Isi judul tetapi waktu terbalik
    const titleInput = screen.getByLabelText(/Judul Kegiatan/i);
    fireEvent.change(titleInput, { target: { value: 'Review PR #25' } });
    fireEvent.change(screen.getByLabelText(/Jam Selesai/i), {
      target: { value: '08:30' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Jadwal' }));
    expect(
      await screen.findByText(/Waktu selesai \(endAt\) harus setelah waktu mulai/i),
    ).toBeInTheDocument();

    // Perbaiki jam selesai + pilih tag & pengingat -> API error tidak menghapus input
    fireEvent.change(screen.getByLabelText(/Jam Selesai/i), {
      target: { value: '11:00' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Rapat/i }));
    fireEvent.change(screen.getByLabelText(/Pengingat/i), {
      target: { value: '30' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Jadwal' }));

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent(/tag jadwal tidak ditemukan/i);
    expect(titleInput).toHaveValue('Review PR #25');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('mengirim batas waktu eksplisit saat Sepanjang hari aktif dan menampilkan peringatan konflik (mengabaikan CANCELLED) lalu tetap bisa disimpan', async () => {
    const fetchMock = stubApi({
      'POST /schedule/events': () => res(makeScheduleEvent({ id: 'new-1' }), 201),
    });
    const onClose = vi.fn();

    const activeConflict = makeScheduleEvent({
      id: 'existing-active',
      title: 'Rapat Sprint',
      startAt: '2027-01-05T09:00:00+07:00',
      endAt: '2027-01-05T10:00:00+07:00',
      status: 'SCHEDULED',
    });
    const cancelledEvent = makeScheduleEvent({
      id: 'existing-cancelled',
      title: 'Rapat Batal',
      startAt: '2027-01-05T09:00:00+07:00',
      endAt: '2027-01-05T10:00:00+07:00',
      status: 'CANCELLED',
    });

    render(
      <TestWrapper>
        <ScheduleEventFormModal
          isOpen
          mode="create"
          initialDate="2027-01-05"
          initialStartTime="09:30"
          initialEndTime="10:30"
          tags={[TAG_RAPAT]}
          existingEvents={[activeConflict, cancelledEvent]}
          onClose={onClose}
        />
      </TestWrapper>,
    );

    fireEvent.change(screen.getByLabelText(/Judul Kegiatan/i), {
      target: { value: 'Workshop API' },
    });
    fireEvent.click(screen.getByLabelText(/Sepanjang hari/i));

    // Submit pertama -> muncul peringatan konflik (hanya Rapat Sprint, BUKAN Rapat Batal)
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Jadwal' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/Rapat Sprint/i);
    expect(alert).not.toHaveTextContent(/Rapat Batal/i);
    expect(fetchMock).not.toHaveBeenCalled();

    // Konfirmasi tetap simpan -> POST terkirim dengan allDay=true dan batas eksplisit +07:00
    fireEvent.click(
      screen.getByRole('button', { name: 'Tetap Simpan Jadwal' }),
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body).toMatchObject({
      title: 'Workshop API',
      allDay: true,
      startAt: '2027-01-05T00:00:00+07:00',
      endAt: '2027-01-06T00:00:00+07:00',
      timezone: 'Asia/Jakarta',
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('mode edit mengubah field via PATCH /:id dan mengubah status via PATCH /:id/status', async () => {
    const existing = makeScheduleEvent();
    const fetchMock = stubApi({
      [`PATCH /schedule/events/${existing.id}`]: () =>
        res({ ...existing, title: 'Daily Standup Updated' }),
      [`PATCH /schedule/events/${existing.id}/status`]: () =>
        res({ ...existing, title: 'Daily Standup Updated', status: 'DONE' }),
    });
    const onClose = vi.fn();

    render(
      <TestWrapper>
        <ScheduleEventFormModal
          isOpen
          mode="edit"
          initialEvent={existing}
          initialDate="2027-01-05"
          tags={[TAG_RAPAT, TAG_BACKEND]}
          existingEvents={[existing]}
          onClose={onClose}
        />
      </TestWrapper>,
    );

    fireEvent.change(screen.getByLabelText(/Judul Kegiatan/i), {
      target: { value: 'Daily Standup Updated' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Selesai' }));
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(new URL(String(fetchMock.mock.calls[0]?.[0])).pathname).toBe(
      `/api/v1/schedule/events/${existing.id}`,
    );
    expect(new URL(String(fetchMock.mock.calls[1]?.[0])).pathname).toBe(
      `/api/v1/schedule/events/${existing.id}/status`,
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('detail modal mendukung Tandai Selesai, Batalkan, Kembalikan ke Terjadwal, Hapus dengan konfirmasi, dan tombol Buat Logbook hanya saat DONE', async () => {
    const scheduledEvent = makeScheduleEvent({ status: 'SCHEDULED' });
    const fetchMock = stubApi({
      [`PATCH /schedule/events/${scheduledEvent.id}/status`]: () =>
        res({ ...scheduledEvent, status: 'DONE' }),
      [`DELETE /schedule/events/${scheduledEvent.id}`]: () => res({}, 204),
    });
    const onClose = vi.fn();
    const onEdit = vi.fn();
    const onEventUpdated = vi.fn();

    const { rerender } = render(
      <TestWrapper>
        <ScheduleEventDetailModal
          event={scheduledEvent}
          availableTags={[TAG_RAPAT]}
          today="2027-01-05"
          onClose={onClose}
          onEdit={onEdit}
          onEventUpdated={onEventUpdated}
        />
      </TestWrapper>,
    );

    // Belum selesai -> tombol Buat Logbook belum tampil
    expect(
      screen.queryByRole('button', { name: /Buat Logbook/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Tandai Selesai/i }));
    await waitFor(() => expect(onEventUpdated).toHaveBeenCalledTimes(1));

    // Render ulang dalam state DONE -> Buat Logbook & Kembalikan ke Terjadwal muncul
    rerender(
      <TestWrapper>
        <ScheduleEventDetailModal
          event={{ ...scheduledEvent, status: 'DONE' }}
          availableTags={[TAG_RAPAT]}
          today="2027-01-05"
          onClose={onClose}
          onEdit={onEdit}
          onEventUpdated={onEventUpdated}
        />
      </TestWrapper>,
    );

    expect(
      screen.getByRole('button', { name: /Buat Logbook/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Kembalikan ke Terjadwal/i }),
    ).toBeInTheDocument();

    // Klik Hapus -> muncul ConfirmModal sebelum DELETE dikirim
    fireEvent.click(screen.getByRole('button', { name: /^Hapus$/i }));
    const confirmDialog = await screen.findByRole('dialog', {
      name: /Hapus Jadwal Kegiatan/i,
    });
    fireEvent.click(
      within(confirmDialog).getByRole('button', { name: /Ya, Hapus/i }),
    );

    await waitFor(() => {
      const hasDelete = fetchMock.mock.calls.some(
        ([, init]) => (init?.method ?? 'GET') === 'DELETE',
      );
      expect(hasDelete).toBe(true);
    });
    expect(onClose).toHaveBeenCalled();
  });
});
