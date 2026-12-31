import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { res, stubApi } from '../../test/api-stub.js';
import { TestWrapper } from '../../test/test-utils.js';
import { InternshipCalendarSection } from './internship-calendar-section.js';

const PERIOD_ACTIVE = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Magang Semester 7',
  institution: 'PT Teknologi Nusantara',
  startDate: '2026-09-01',
  endDate: '2026-12-31',
  workdays: [1, 2, 3, 4, 5],
  targetLogCount: 80,
  isActive: true,
  createdAt: '2026-09-01T00:00:00.000Z',
  updatedAt: '2026-09-01T00:00:00.000Z',
};

const PERIOD_PAST = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Magang Semester 6',
  institution: 'CV Karya Digital',
  startDate: '2026-02-01',
  endDate: '2026-05-31',
  workdays: [1, 2, 3, 4, 5, 6],
  targetLogCount: null,
  isActive: false,
  createdAt: '2026-02-01T00:00:00.000Z',
  updatedAt: '2026-02-01T00:00:00.000Z',
};

describe('InternshipCalendarSection (Pengaturan)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('menampilkan empty state yang jelas bila belum ada periode dan memvalidasi form tambah periode', async () => {
    const fetchMock = stubApi({
      'GET /calendar/periods': () => res([]),
      'POST /calendar/periods': () => res(PERIOD_ACTIVE, 201),
    });

    render(
      <TestWrapper>
        <InternshipCalendarSection />
      </TestWrapper>,
    );

    expect(
      await screen.findByText(/Belum ada periode magang yang diatur/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Tambah Periode/i }));
    const dialog = screen.getByRole('dialog', { name: 'Tambah Periode Magang' });

    // Validasi: endDate < startDate ditolak
    fireEvent.change(within(dialog).getByLabelText(/Nama Periode/i), {
      target: { value: 'Magang Baru' },
    });
    fireEvent.change(within(dialog).getByLabelText(/Tanggal Mulai/i), {
      target: { value: '2026-11-20' },
    });
    fireEvent.change(within(dialog).getByLabelText(/Tanggal Selesai/i), {
      target: { value: '2026-11-01' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Simpan Periode' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      /Tanggal selesai tidak boleh sebelum tanggal mulai/i,
    );
    expect(
      fetchMock.mock.calls.some(
        ([, init]) => (init as RequestInit | undefined)?.method === 'POST',
      ),
    ).toBe(false);

    // Perbaiki tanggal dan submit
    fireEvent.change(within(dialog).getByLabelText(/Tanggal Selesai/i), {
      target: { value: '2026-12-20' },
    });
    fireEvent.change(within(dialog).getByLabelText(/Institusi/i), {
      target: { value: 'PT Teknologi Nusantara' },
    });
    fireEvent.change(within(dialog).getByLabelText(/Target Jumlah Logbook/i), {
      target: { value: '45' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Simpan Periode' }));

    await waitFor(() => {
      const postCall = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).includes('/calendar/periods') &&
          (init as RequestInit | undefined)?.method === 'POST',
      );
      expect(postCall).toBeDefined();
      const body = JSON.parse(String((postCall![1] as RequestInit).body));
      expect(body).toMatchObject({
        name: 'Magang Baru',
        institution: 'PT Teknologi Nusantara',
        startDate: '2026-11-20',
        endDate: '2026-12-20',
        workdays: [1, 2, 3, 4, 5],
        targetLogCount: 45,
        isActive: true,
      });
    });
  });

  it('menampilkan periode aktif & riwayat, mendukung aktivasi dan penghapusan dengan konfirmasi', async () => {
    const fetchMock = stubApi({
      'GET /calendar/periods': () => res([PERIOD_ACTIVE, PERIOD_PAST]),
      [`PATCH /calendar/periods/${PERIOD_PAST.id}`]: () =>
        res({ ...PERIOD_PAST, isActive: true }),
      [`DELETE /calendar/periods/${PERIOD_PAST.id}`]: () => res(null, 204),
    });

    render(
      <TestWrapper>
        <InternshipCalendarSection />
      </TestWrapper>,
    );

    expect(await screen.findByText('Magang Semester 7')).toBeInTheDocument();
    expect(screen.getByText('Magang Semester 6')).toBeInTheDocument();
    expect(screen.getByText('Aktif')).toBeInTheDocument();

    // Aktifkan periode riwayat
    fireEvent.click(screen.getByRole('button', { name: 'Aktifkan' }));
    await waitFor(() => {
      const patchCall = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).includes(`/calendar/periods/${PERIOD_PAST.id}`) &&
          (init as RequestInit | undefined)?.method === 'PATCH',
      );
      expect(patchCall).toBeDefined();
      expect(JSON.parse(String((patchCall![1] as RequestInit).body))).toEqual({
        isActive: true,
      });
    });

    // Hapus periode riwayat via ConfirmModal
    fireEvent.click(
      screen.getByRole('button', { name: 'Hapus periode Magang Semester 6' }),
    );
    expect(screen.getByText('Hapus Periode Magang?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hapus Periode' }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).includes(`/calendar/periods/${PERIOD_PAST.id}`) &&
            (init as RequestInit | undefined)?.method === 'DELETE',
        ),
      ).toBe(true);
    });
  });
});
