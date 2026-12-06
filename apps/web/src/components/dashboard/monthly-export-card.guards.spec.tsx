import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/api-error.js';
import { TestWrapper } from '../../test/test-utils.js';
import { MonthlyExportCard } from './monthly-export-card.js';

const downloadMock = vi.hoisted(() => vi.fn());

vi.mock('../../api/exports.js', () => ({
  downloadMonthlyExport: downloadMock,
}));

function renderCard() {
  return render(
    <TestWrapper>
      <MonthlyExportCard />
    </TestWrapper>,
  );
}

const prevButton = () =>
  screen.getByRole('button', { name: 'Bulan sebelumnya' });
const nextButton = () =>
  screen.getByRole('button', { name: 'Bulan berikutnya' });
const exportButton = (format: 'PDF' | 'DOCX') =>
  screen.getByRole('button', { name: new RegExp(`sebagai ${format}`) });

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('MonthlyExportCard: guard anti-bug', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 9, 10, 0, 0));
    downloadMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('saat mengunduh: semua kontrol nonaktif, status loading tampil, klik ganda diabaikan', async () => {
    const pending = deferred<string>();
    downloadMock.mockReturnValue(pending.promise);
    renderCard();

    fireEvent.click(exportButton('PDF'));
    fireEvent.click(exportButton('PDF')); // klik ganda sinkron
    fireEvent.click(exportButton('DOCX'));

    expect(downloadMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Menyiapkan PDF...')).toBeInTheDocument();
    expect(exportButton('PDF')).toBeDisabled();
    expect(exportButton('DOCX')).toBeDisabled();
    expect(prevButton()).toBeDisabled();
    expect(nextButton()).toBeDisabled();
    expect(
      screen.getByRole('region', { name: 'Ekspor Rekap Bulanan' }),
    ).toHaveAttribute('aria-busy', 'true');

    pending.resolve('daydone-logbook-2026-11.pdf');
    await waitFor(() => expect(exportButton('PDF')).toBeEnabled());
    expect(screen.queryByText('Menyiapkan PDF...')).not.toBeInTheDocument();
    expect(prevButton()).toBeEnabled();
    expect(downloadMock).toHaveBeenCalledTimes(1);
  });

  it('error API tampil di role="alert" dan bisa ditutup', async () => {
    downloadMock.mockRejectedValue(
      new ApiError({ statusCode: 400, message: 'Format month harus YYYY-MM' }),
    );
    renderCard();

    fireEvent.click(exportButton('PDF'));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Format month harus YYYY-MM');
    expect(exportButton('PDF')).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Tutup pesan error' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('error jaringan memakai pesan umum berbahasa Indonesia', async () => {
    downloadMock.mockRejectedValue(new TypeError('Failed to fetch'));
    renderCard();

    fireEvent.click(exportButton('DOCX'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tidak dapat terhubung ke server',
    );
  });

  it('error hilang saat ganti bulan atau memulai unduhan baru', async () => {
    downloadMock.mockRejectedValueOnce(
      new ApiError({ statusCode: 500, message: 'Server error' }),
    );
    renderCard();

    fireEvent.click(exportButton('PDF'));
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    fireEvent.click(prevButton());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    downloadMock.mockRejectedValueOnce(
      new ApiError({ statusCode: 500, message: 'Server error lagi' }),
    );
    fireEvent.click(exportButton('PDF'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Server error lagi',
    );

    downloadMock.mockResolvedValueOnce('ok.pdf');
    fireEvent.click(exportButton('PDF'));
    await waitFor(() =>
      expect(screen.queryByRole('alert')).not.toBeInTheDocument(),
    );
  });

  it('tidak setState setelah unmount (tanpa warning) saat unduhan selesai/gagal', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const pending = deferred<string>();
    downloadMock.mockReturnValue(pending.promise);
    const { unmount } = renderCard();

    fireEvent.click(exportButton('PDF'));
    unmount();
    pending.reject(new ApiError({ statusCode: 500, message: 'terlambat' }));
    await Promise.resolve();
    await Promise.resolve();

    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
