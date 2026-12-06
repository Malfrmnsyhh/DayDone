import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

const monthLabel = () => screen.getByTestId('export-month-label').textContent;
const prevButton = () =>
  screen.getByRole('button', { name: 'Bulan sebelumnya' });
const nextButton = () =>
  screen.getByRole('button', { name: 'Bulan berikutnya' });
const exportButton = (format: 'PDF' | 'DOCX') =>
  screen.getByRole('button', { name: new RegExp(`sebagai ${format}`) });

describe('MonthlyExportCard (Fase E2)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // Senin, 9 November 2026 (waktu lokal)
    vi.setSystemTime(new Date(2026, 10, 9, 10, 0, 0));
    downloadMock.mockReset();
    downloadMock.mockResolvedValue('daydone-logbook-2026-11.pdf');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('awalnya menampilkan bulan berjalan dan tombol bulan berikutnya nonaktif', () => {
    renderCard();

    expect(monthLabel()).toBe('November 2026');
    expect(nextButton()).toBeDisabled();
    expect(prevButton()).toBeEnabled();
    expect(exportButton('PDF')).toBeEnabled();
    expect(exportButton('DOCX')).toBeEnabled();
    expect(exportButton('PDF')).toHaveAccessibleName(
      'Unduh rekap November 2026 sebagai PDF',
    );
  });

  it('mengganti bulan mundur lalu maju; bulan mendatang tidak bisa dipilih', () => {
    renderCard();

    fireEvent.click(prevButton());
    expect(monthLabel()).toBe('Oktober 2026');
    expect(nextButton()).toBeEnabled();

    fireEvent.click(prevButton());
    expect(monthLabel()).toBe('September 2026');

    fireEvent.click(nextButton());
    fireEvent.click(nextButton());
    expect(monthLabel()).toBe('November 2026');
    expect(nextButton()).toBeDisabled();

    fireEvent.click(nextButton()); // disabled: tidak berpengaruh
    expect(monthLabel()).toBe('November 2026');
  });

  it('mengunduh PDF dan DOCX untuk bulan yang dipilih', async () => {
    renderCard();

    fireEvent.click(prevButton());
    fireEvent.click(exportButton('PDF'));
    await waitFor(() =>
      expect(downloadMock).toHaveBeenCalledWith('2026-10', 'pdf'),
    );
    await waitFor(() => expect(exportButton('DOCX')).toBeEnabled());

    fireEvent.click(exportButton('DOCX'));
    await waitFor(() =>
      expect(downloadMock).toHaveBeenLastCalledWith('2026-10', 'docx'),
    );
    await waitFor(() => expect(exportButton('PDF')).toBeEnabled());
    expect(downloadMock).toHaveBeenCalledTimes(2);
  });
});
