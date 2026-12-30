import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { res, stubApi } from '../test/api-stub.js';
import { TestWrapper } from '../test/test-utils.js';
import { RecapPage } from './recap-page.js';

const downloadMock = vi.hoisted(() => vi.fn());

vi.mock('../api/exports.js', () => ({
  downloadMonthlyExport: downloadMock,
}));

function renderRecap(path = '/recap') {
  return render(
    <TestWrapper initialEntries={[path]} routePath="/recap">
      <RecapPage />
    </TestWrapper>,
  );
}

describe('RecapPage (/recap)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    downloadMock.mockReset();
    downloadMock.mockResolvedValue('daydone-logbook.pdf');
    vi.useFakeTimers({ toFake: ['Date'] });
    // Senin, 9 November 2026
    vi.setSystemTime(new Date(2026, 10, 9, 10, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('memakai pemilih bulan bersama (?month=YYYY-MM), menampilkan statistik, kalender, hari kosong, dan jumlah data ekspor', async () => {
    const fetchMock = stubApi({
      'GET /logs/stats': (url: string) => {
        const u = new URL(url, 'http://localhost');
        const month = u.searchParams.get('month');
        if (month === '2026-10') {
          return res({
            month: '2026-10',
            totalThisMonth: 17,
            totalAllTime: 82,
            loggedDates: ['2026-10-01', '2026-10-02'],
          });
        }
        return res({
          month: '2026-11',
          totalThisMonth: 4,
          totalAllTime: 82,
          loggedDates: ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05'],
        });
      },
    });

    renderRecap('/recap?month=2026-10');

    expect(screen.getByTestId('recap-month-label')).toHaveTextContent(
      'Oktober 2026',
    );
    expect(
      await screen.findByText(/17 logbook Oktober 2026 akan diekspor/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('list', { name: 'Kalender kehadiran Oktober 2026' }),
    ).toBeInTheDocument();

    // Ekspor PDF memakai bulan yang sama (2026-10)
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Unduh rekap Oktober 2026 sebagai PDF',
      }),
    );
    await waitFor(() =>
      expect(downloadMock).toHaveBeenCalledWith('2026-10', 'pdf'),
    );

    // Klik "Bulan Ini" -> berpindah ke November 2026 & memanggil /logs/stats?month=2026-11
    fireEvent.click(screen.getByRole('button', { name: 'Bulan Ini' }));
    expect(screen.getByTestId('recap-month-label')).toHaveTextContent(
      'November 2026',
    );
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([u]) =>
          String(u).includes('/logs/stats?month=2026-11'),
        ),
      ).toBe(true),
    );
    expect(
      await screen.findByText(/4 logbook November 2026 akan diekspor/i),
    ).toBeInTheDocument();
  });

  it('menonaktifkan tombol ekspor dan menampilkan penjelasan saat bulan terpilih berisi 0 logbook', async () => {
    stubApi({
      'GET /logs/stats': () =>
        res({
          month: '2026-09',
          totalThisMonth: 0,
          totalAllTime: 82,
          loggedDates: [],
        }),
    });

    renderRecap('/recap?month=2026-09');

    expect(
      await screen.findByText(/Belum ada logbook pada September 2026 untuk diekspor/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Tombol ekspor dinonaktifkan agar tidak mengunduh dokumen kosong/i),
    ).toBeInTheDocument();

    const pdfBtn = screen.getByRole('button', {
      name: 'Unduh rekap September 2026 sebagai PDF',
    });
    const docxBtn = screen.getByRole('button', {
      name: 'Unduh rekap September 2026 sebagai DOCX',
    });
    expect(pdfBtn).toBeDisabled();
    expect(docxBtn).toBeDisabled();

    fireEvent.click(pdfBtn);
    fireEvent.click(docxBtn);
    expect(downloadMock).not.toHaveBeenCalled();
  });

  it('menormalisasi parameter ?month tidak valid atau bulan mendatang ke bulan berjalan', async () => {
    stubApi({
      'GET /logs/stats': () =>
        res({
          month: '2026-11',
          totalThisMonth: 1,
          totalAllTime: 1,
          loggedDates: ['2026-11-09'],
        }),
    });

    renderRecap('/recap?month=2099-99');

    expect(screen.getByTestId('recap-month-label')).toHaveTextContent(
      'November 2026',
    );
    expect(
      screen.getByRole('button', { name: 'Bulan berikutnya' }),
    ).toBeDisabled();
    expect(
      await screen.findByText(/1 logbook November 2026 akan diekspor/i),
    ).toBeInTheDocument();
  });
});
