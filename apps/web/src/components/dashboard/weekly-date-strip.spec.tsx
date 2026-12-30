import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TestWrapper } from '../../test/test-utils.js';
import { WeeklyDateStrip } from './weekly-date-strip.js';

describe('WeeklyDateStrip Component (W3)', () => {
  // Jumat, 27 November 2026 -> minggu 23–29 Nov 2026
  const today = '2026-11-27';

  it('menampilkan 7 kapsul hari (Sen–Min), tautan hari kerja kosong, dan menonaktifkan tanggal mendatang', () => {
    render(
      <TestWrapper>
        <WeeklyDateStrip
          today={today}
          loggedDates={['2026-11-23', '2026-11-24', '2026-11-26']}
        />
      </TestWrapper>,
    );

    expect(screen.getByText('Aktivitas Minggu Ini')).toBeInTheDocument();
    expect(screen.getByText(/23–29 Nov 2026/i)).toBeInTheDocument();

    // Rabu 25 Nov 2026 belum diisi -> link ke /logs/new?date=2026-11-25 dengan bingkai putus-putus (non-warna)
    const missingWedLink = screen.getByRole('link', {
      name: /Isi logbook susulan untuk Rabu, 25 November 2026/i,
    });
    expect(missingWedLink).toHaveAttribute('href', '/logs/new?date=2026-11-25');
    expect(missingWedLink).toHaveClass('border-dashed');

    // Jumat 27 Nov 2026 (hari ini, belum diisi) -> link ke /logs/new?date=2026-11-27 dengan aria-current="date"
    const todayLink = screen.getByRole('link', {
      name: /Catat logbook hari ini, Jumat, 27 November 2026/i,
    });
    expect(todayLink).toHaveAttribute('href', '/logs/new?date=2026-11-27');
    expect(todayLink).toHaveAttribute('aria-current', 'date');
    expect(todayLink).toHaveClass('border-calendar-today-border');

    // Sabtu 28 Nov & Minggu 29 Nov (masa depan) -> aria-disabled="true"
    expect(
      screen.getByLabelText(/Sabtu, 28 November 2026 \(tanggal mendatang\)/i),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByLabelText(/Minggu, 29 November 2026 \(tanggal mendatang\)/i),
    ).toHaveAttribute('aria-disabled', 'true');
  });

  it('memanggil onSelectLoggedDate saat kapsul tanggal yang sudah terisi diklik', () => {
    const onSelectLoggedDate = vi.fn();

    render(
      <TestWrapper>
        <WeeklyDateStrip
          today={today}
          loggedDates={['2026-11-26']}
          onSelectLoggedDate={onSelectLoggedDate}
        />
      </TestWrapper>,
    );

    const loggedThuBtn = screen.getByRole('button', {
      name: /Tampilkan logbook Kamis, 26 November 2026/i,
    });
    fireEvent.click(loggedThuBtn);

    expect(onSelectLoggedDate).toHaveBeenCalledTimes(1);
    expect(onSelectLoggedDate).toHaveBeenCalledWith('2026-11-26');
  });
});
