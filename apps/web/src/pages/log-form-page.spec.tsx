import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LogFormPage } from './log-form-page.js';
import { TestWrapper } from '../test/test-utils.js';

describe('LogFormPage Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('mode buat: tanggal default hari ini, input tanggal aktif dan memiliki batas max', async () => {
    render(
      <TestWrapper initialEntries={['/logs/new']} routePath="/logs/new">
        <LogFormPage />
      </TestWrapper>,
    );

    expect(screen.getByText('Tulis Logbook Baru')).toBeInTheDocument();
    const dateInput = screen.getByLabelText(/Tanggal Logbook/i);
    expect(dateInput).not.toBeDisabled();
    expect(dateInput).toHaveAttribute('max');
  });

  it('mode buat: tanggal terisi dari query ?date= (dari ringkasan hari kosong)', async () => {
    render(
      <TestWrapper
        initialEntries={['/logs/new?date=2026-11-03']}
        routePath="/logs/new"
      >
        <LogFormPage />
      </TestWrapper>,
    );

    expect(screen.getByLabelText(/Tanggal Logbook/i)).toHaveValue('2026-11-03');
  });

  it('mode buat: query ?date= yang tidak valid diabaikan (kembali ke hari ini)', async () => {
    render(
      <TestWrapper
        initialEntries={['/logs/new?date=bukan-tanggal']}
        routePath="/logs/new"
      >
        <LogFormPage />
      </TestWrapper>,
    );

    expect(screen.getByLabelText(/Tanggal Logbook/i)).not.toHaveValue(
      'bukan-tanggal',
    );
  });

  it('mode ubah: data terisi dari detail, tanggal TIDAK di-disable', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes('/logs/log-123')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            id: 'log-123',
            date: '2026-11-04',
            description: 'Deskripsi yang akan diedit',
            attachments: [],
            attachmentCount: 0,
            createdAt: '2026-11-04T00:00:00.000Z',
            updatedAt: '2026-11-04T00:00:00.000Z',
          }),
        };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <TestWrapper
        initialEntries={['/logs/log-123/edit']}
        routePath="/logs/:id/edit"
      >
        <LogFormPage />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByText('Ubah Catatan Logbook')).toBeInTheDocument();
    });

    const dateInput = screen.getByLabelText(/Tanggal Logbook/i) as HTMLInputElement;
    expect(dateInput).not.toBeDisabled();
    expect(dateInput.value).toBe('2026-11-04');

    const descInput = screen.getByLabelText(/Deskripsi Kegiatan Magang/i) as HTMLTextAreaElement;
    expect(descInput.value).toBe('Deskripsi yang akan diedit');
  });

  it('validasi form: deskripsi kosong ditolak dengan pesan validasi', async () => {
    render(
      <TestWrapper initialEntries={['/logs/new']} routePath="/logs/new">
        <LogFormPage />
      </TestWrapper>,
    );

    const submitBtn = screen.getByRole('button', { name: /Simpan Logbook/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Deskripsi wajib diisi/i)).toBeInTheDocument();
    });
  });

  it('penanganan 409 LOG_DATE_CONFLICT pada mode buat: tampilkan pesan dan link ke logbook terkait', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => {
      return {
        ok: false,
        status: 409,
        json: async () => ({
          statusCode: 409,
          code: 'LOG_DATE_CONFLICT',
          message: 'Logbook untuk tanggal ini sudah pernah dibuat',
          existingLogId: 'existing-uuid-999',
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <TestWrapper initialEntries={['/logs/new']} routePath="/logs/new">
        <LogFormPage />
      </TestWrapper>,
    );

    const descInput = screen.getByLabelText(/Deskripsi Kegiatan Magang/i);
    fireEvent.change(descInput, { target: { value: 'Aktivitas magang hari ini' } });

    const submitBtn = screen.getByRole('button', { name: /Simpan Logbook/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(
        screen.getByText(/Logbook untuk tanggal ini sudah pernah dibuat/i),
      ).toBeInTheDocument();
      const link = screen.getByRole('link', {
        name: /Buka logbook tanggal itu/i,
      });
      expect(link).toHaveAttribute('href', '/logs/existing-uuid-999');
    });
  });

  it('penanganan 409 LOG_DATE_CONFLICT pada mode ubah: tanggal bentrok dengan tanggal logbook lain', async () => {
    const fetchMock = vi.fn().mockImplementation(async (_url: string, opts?: any) => {
      if (opts?.method === 'PATCH') {
        return {
          ok: false,
          status: 409,
          json: async () => ({
            statusCode: 409,
            code: 'LOG_DATE_CONFLICT',
            message: 'Logbook untuk tanggal ini sudah pernah dibuat',
            existingLogId: 'conflict-target-id',
          }),
        };
      }

      // Initial GET log detail
      return {
        ok: true,
        status: 200,
        json: async () => ({
          id: 'log-current-id',
          date: '2026-11-03',
          description: 'Logbook yang sedang diubah',
          attachments: [],
          attachmentCount: 0,
          createdAt: '2026-11-03T00:00:00.000Z',
          updatedAt: '2026-11-03T00:00:00.000Z',
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <TestWrapper
        initialEntries={['/logs/log-current-id/edit']}
        routePath="/logs/:id/edit"
      >
        <LogFormPage />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByText('Ubah Catatan Logbook')).toBeInTheDocument();
    });

    const dateInput = screen.getByLabelText(/Tanggal Logbook/i);
    // Ubah tanggal ke tanggal lain yang ternyata sudah ada
    fireEvent.change(dateInput, { target: { value: '2026-11-01' } });

    const submitBtn = screen.getByRole('button', { name: /Simpan Perubahan/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      const link = screen.getByRole('link', {
        name: /Buka logbook tanggal itu/i,
      });
      expect(link).toHaveAttribute('href', '/logs/conflict-target-id');
    });
  });

  it('proteksi unsaved changes: memblokir navigasi SPA via ConfirmModal dan mengaktifkan beforeunload', async () => {
    render(
      <TestWrapper initialEntries={['/logs/new']} routePath="/logs/new">
        <LogFormPage />
      </TestWrapper>,
    );

    const descInput = screen.getByLabelText(/Deskripsi Kegiatan Magang/i);
    fireEvent.change(descInput, { target: { value: 'Draf belum disimpan' } });

    expect(screen.getByText('Perubahan Belum Tersimpan')).toBeInTheDocument();

    // Verifikasi event beforeunload diblokir saat form kotor
    const beforeUnloadEvent = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(beforeUnloadEvent);
    expect(beforeUnloadEvent.defaultPrevented).toBe(true);

    // Klik Batal -> useBlocker memunculkan modal konfirmasi
    fireEvent.click(screen.getByRole('link', { name: 'Batal' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /Tinggalkan Halaman\?/i }),
      ).toBeInTheDocument();
    });

    // Klik Lanjut Menulis -> tetap di halaman form dan draf tetap utuh
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut Menulis' }));
    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: /Tinggalkan Halaman\?/i }),
      ).not.toBeInTheDocument();
    });
    expect(descInput).toHaveValue('Draf belum disimpan');

    // Klik Batal lagi lalu Ya, Tinggalkan -> navigasi lolos ke fallback route
    fireEvent.click(screen.getByRole('link', { name: 'Batal' }));
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Ya, Tinggalkan' }),
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ya, Tinggalkan' }));

    await waitFor(() => {
      expect(screen.getByTestId('fallback-route')).toBeInTheDocument();
    });
  });

  it('anti double-submit dan redirect sukses melewati useBlocker tanpa memunculkan modal konfirmasi', async () => {
    let resolvePost: ((value: unknown) => void) | undefined;
    // GET /tags (dimuat form untuk TagPicker) dijawab langsung; hanya POST /logs yang ditahan.
    const fetchMock = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (String(url).includes('/tags') && (init?.method ?? 'GET') === 'GET') {
        return Promise.resolve({ ok: true, status: 200, json: async () => [] });
      }
      return new Promise((resolve) => {
        resolvePost = resolve;
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    const postCalls = () =>
      fetchMock.mock.calls.filter(([, init]) => (init?.method ?? 'GET') === 'POST');

    render(
      <TestWrapper initialEntries={['/logs/new']} routePath="/logs/new">
        <LogFormPage />
      </TestWrapper>,
    );

    const descInput = screen.getByLabelText(/Deskripsi Kegiatan Magang/i);
    fireEvent.change(descInput, { target: { value: 'Aktivitas magang selesai' } });

    const submitBtn = screen.getByRole('button', { name: /Simpan Logbook/i });
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(postCalls()).toHaveLength(1);
      expect(screen.getByRole('button', { name: /Menyimpan/i })).toBeDisabled();
    });

    resolvePost!({
      ok: true,
      status: 201,
      json: async () => ({
        id: 'created-log-1',
        date: '2026-11-05',
        description: 'Aktivitas magang selesai',
        attachmentCount: 0,
        attachments: [],
        createdAt: '2026-11-05T00:00:00.000Z',
        updatedAt: '2026-11-05T00:00:00.000Z',
      }),
    });

    // Redirect langsung lolos ke rute detail (fallback-route di TestWrapper) tanpa diblokir ConfirmModal
    await waitFor(() => {
      expect(screen.getByTestId('fallback-route')).toBeInTheDocument();
    });
    expect(
      screen.queryByRole('heading', { name: /Tinggalkan Halaman\?/i }),
    ).not.toBeInTheDocument();
  });

  it('query ?date= tanggal kalender mustahil (2026-02-31) atau masa depan (2099-01-01) diabaikan', () => {
    const { unmount } = render(
      <TestWrapper
        initialEntries={['/logs/new?date=2026-02-31']}
        routePath="/logs/new"
      >
        <LogFormPage />
      </TestWrapper>,
    );

    expect(screen.getByLabelText(/Tanggal Logbook/i)).not.toHaveValue(
      '2026-02-31',
    );
    unmount();

    render(
      <TestWrapper
        initialEntries={['/logs/new?date=2099-01-01']}
        routePath="/logs/new"
      >
        <LogFormPage />
      </TestWrapper>,
    );

    expect(screen.getByLabelText(/Tanggal Logbook/i)).not.toHaveValue(
      '2099-01-01',
    );
  });
});
