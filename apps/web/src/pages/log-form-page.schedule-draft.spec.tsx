import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../auth/auth-context.js';
import type { LogbookDraftFromSchedule } from '../components/schedule/schedule-layout.js';
import { makeTag, res, stubApi } from '../test/api-stub.js';
import {
  createTestQueryClient,
  defaultMockAuthValue,
} from '../test/test-utils.js';
import { ThemeProvider } from '../theme/theme-context.js';
import { LogFormPage } from './log-form-page.js';

const TAG_BACKEND = makeTag(1, {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Backend',
  color: 'amber',
});
const TAG_RAPAT = makeTag(2, {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Rapat',
  color: 'sky',
});

function renderWithScheduleDraft(draft: LogbookDraftFromSchedule) {
  const router = createMemoryRouter(
    [
      { path: '/logs/new', element: <LogFormPage /> },
      { path: '/logs/:id', element: <div>Detail Logbook</div> },
    ],
    {
      initialEntries: [
        {
          pathname: '/logs/new',
          search: `?date=${draft.date}`,
          state: { scheduleDraft: draft },
        },
      ],
    },
  );
  const queryClient = createTestQueryClient();

  return render(
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={defaultMockAuthValue}>
          <RouterProvider router={router} />
        </AuthContext.Provider>
      </QueryClientProvider>
    </ThemeProvider>,
  );
}

describe('LogFormPage: prefill draft Buat Logbook dari jadwal selesai', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 0, 6, 10, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('mengisi tanggal, deskripsi, dan tag tersedia tanpa menyimpan otomatis, serta menangani 409 konflik tanpa menimpa logbook lama', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([TAG_BACKEND, TAG_RAPAT]),
      'POST /logs': () =>
        res(
          {
            statusCode: 409,
            code: 'LOG_DATE_CONFLICT',
            message: 'Logbook untuk tanggal 2027-01-05 sudah ada',
            existingLogId: 'existing-log-99',
          },
          409,
        ),
    });

    renderWithScheduleDraft({
      date: '2027-01-05',
      description: 'Deploy API v2\n\nMigrasi tabel dan smoke test.',
      tagIds: [TAG_BACKEND.id, '99999999-9999-4999-8999-999999999999'],
      sourceEventId: 'ev-done-1',
      sourceEventTitle: 'Deploy API v2',
      dateClampedToToday: false,
    });

    // Tidak menyimpan otomatis saat halaman dibuka
    expect(
      await screen.findByText(/Draft diisi dari jadwal selesai: Deploy API v2/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Tanggal Logbook/i)).toHaveValue('2027-01-05');
    expect(screen.getByLabelText(/Deskripsi Kegiatan Magang/i)).toHaveValue(
      'Deploy API v2\n\nMigrasi tabel dan smoke test.',
    );

    // Hanya tag tersedia (TAG_BACKEND) yang terpilih; tag terhapus diabaikan
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /Backend/i }),
      ).toHaveAttribute('aria-pressed', 'true'),
    );
    expect(
      screen.getByRole('button', { name: /Rapat/i }),
    ).toHaveAttribute('aria-pressed', 'false');

    const postCallsBeforeClick = fetchMock.mock.calls.filter(
      ([, init]) => (init?.method ?? 'GET') === 'POST',
    );
    expect(postCallsBeforeClick).toHaveLength(0);

    // Klik simpan secara sadar -> bila tanggal sudah ada logbook, tampilkan callout konflik 409
    fireEvent.click(screen.getByRole('button', { name: /Simpan Logbook/i }));

    expect(
      await screen.findByRole('link', { name: /Buka logbook tanggal itu/i }),
    ).toHaveAttribute('href', '/logs/existing-log-99');
  });
});
