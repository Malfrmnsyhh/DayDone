import type { CalendarOverview, LogStats } from '@daydone/shared';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TestWrapper } from '../../test/test-utils.js';
import { RecapVisualSection } from './recap-visual-section.js';

const ACTIVE_OVERVIEW: CalendarOverview = {
  hasActivePeriod: true,
  fallbackMode: null,
  month: '2026-11',
  today: '2026-11-10',
  activePeriod: {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Magang Semester 7',
    institution: 'PT Teknologi Nusantara',
    startDate: '2026-11-02',
    endDate: '2026-11-20',
    workdays: [1, 2, 3, 4, 5],
    targetLogCount: 14,
    isActive: true,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
  todayStatus: {
    date: '2026-11-10',
    inPeriod: true,
    isRoutineWorkday: true,
    isRequired: true,
    status: null,
    note: null,
    kind: 'REQUIRED_WORKDAY',
  },
  dayStatuses: [
    {
      id: 's1',
      periodId: '22222222-2222-4222-8222-222222222222',
      date: '2026-11-03',
      status: 'HOLIDAY',
      note: 'Libur nasional',
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    },
    {
      id: 's2',
      periodId: '22222222-2222-4222-8222-222222222222',
      date: '2026-11-06',
      status: 'WFH',
      note: null,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    },
    {
      id: 's3',
      periodId: '22222222-2222-4222-8222-222222222222',
      date: '2026-11-07',
      status: 'EXTRA_WORKDAY',
      note: 'Lembur',
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    },
  ],
  monthSummary: {
    month: '2026-11',
    requiredDaysElapsed: 7,
    requiredDaysFilled: 5,
    totalLoggedDaysInMonth: 5,
    missingDates: ['2026-11-09', '2026-11-10'],
    exemptDaysCount: 1,
    wfhDaysCount: 1,
    extraWorkdaysCount: 1,
    completionRate: 71,
  },
  streakDays: 0,
  periodProgress: {
    totalRequiredDays: 15,
    requiredDaysElapsed: 7,
    requiredDaysFilled: 5,
    remainingRequiredDays: 8,
    remainingCalendarDays: 10,
    targetLogCount: 14,
    completionRate: 36,
  },
};

const RICH_STATS: LogStats = {
  month: '2026-11',
  totalThisMonth: 6,
  totalAllTime: 25,
  loggedDates: [
    '2026-11-02',
    '2026-11-03', // hari HOLIDAY -> tidak menambah donut konsistensi
    '2026-11-04',
    '2026-11-05',
    '2026-11-06',
    '2026-11-07',
  ],
  taggedLogCount: 5,
  untaggedLogCount: 1,
  tagDistribution: [
    { tagId: 't1', name: 'Feature', slug: 'feature', color: 'periwinkle', logCount: 4 },
    { tagId: 't2', name: 'Bugfix', slug: 'bugfix', color: 'amber', logCount: 3 },
    { tagId: 't3', name: 'Review', slug: 'review', color: 'sky', logCount: 2 },
    { tagId: 't4', name: 'Docs', slug: 'docs', color: 'emerald', logCount: 2 },
    { tagId: 't5', name: 'Meeting', slug: 'meeting', color: 'lilac', logCount: 1 },
    { tagId: 't6', name: 'Testing', slug: 'testing', color: 'amber', logCount: 1 },
    { tagId: 't7', name: 'Deploy', slug: 'deploy', color: 'sky', logCount: 1 },
    { tagId: 't8', name: 'Design', slug: 'design', color: 'lilac', logCount: 1 },
  ],
};

describe('RecapVisualSection Component', () => {
  it('merender keempat chart dengan angka asli, top-6 + Lainnya, untagged, dan komposisi status Kalender Magang', () => {
    render(
      <TestWrapper>
        <RecapVisualSection
          month="2026-11"
          today="2026-11-10"
          stats={RICH_STATS}
          isLoading={false}
          isError={false}
          onRetry={vi.fn()}
          calendarOverview={ACTIVE_OVERVIEW}
        />
      </TestWrapper>,
    );

    // 1. Donut konsistensi: 5 terisi, 2 belum terisi dari 7 hari wajib (71%), logbook HOLIDAY tidak mengubah konsistensi
    const donutCard = screen.getByTestId('consistency-donut-card');
    expect(within(donutCard).getByTestId('consistency-donut-percentage')).toHaveTextContent('71%');
    expect(within(donutCard).getByText('Terisi 5 hari')).toBeInTheDocument();
    expect(within(donutCard).getByText('Belum terisi 2 hari')).toBeInTheDocument();
    expect(within(donutCard).getByText(/1 logbook di hari tidak wajib/i)).toBeInTheDocument();

    // 2. Bar mingguan: Minggu 2 penuh (5 dari 5), Minggu 4 mendatang (bukan 0% gagal)
    const weeklyCard = screen.getByTestId('weekly-consistency-card');
    expect(
      within(weeklyCard).getByText(/5 dari 5 hari wajib terisi \(100%\)/i),
    ).toBeInTheDocument();
    expect(
      within(weeklyCard).getAllByText(/Mendatang · belum berjalan/i).length,
    ).toBeGreaterThanOrEqual(1);

    // 3. Distribusi tag: maksimal 6 teratas (urut logCount desc lalu nama asc -> Deploy & Design masuk top-6; Meeting & Testing masuk Lainnya)
    const tagCard = screen.getByTestId('tag-distribution-card');
    expect(within(tagCard).getByText('Feature')).toBeInTheDocument();
    expect(within(tagCard).getByText('Deploy')).toBeInTheDocument();
    expect(within(tagCard).getByText('Lainnya (2 tag)')).toBeInTheDocument();
    expect(within(tagCard).queryByText('Meeting')).not.toBeInTheDocument();
    expect(within(tagCard).queryByText('Testing')).not.toBeInTheDocument();
    expect(within(tagCard).getByText('1 logbook tanpa tag')).toBeInTheDocument();

    // 4. Komposisi status hari terjadwal: total 19 hari irisan bulan/periode
    const statusCard = screen.getByTestId('status-composition-card');
    expect(
      within(statusCard).getByText(/Total 19 hari terjadwal/i),
    ).toBeInTheDocument();
    expect(within(statusCard).getByText('Hari kerja rutin')).toBeInTheDocument();
    expect(within(statusCard).getByText('WFH')).toBeInTheDocument();
    expect(within(statusCard).getByText('Hari kerja tambahan')).toBeInTheDocument();
  });

  it('menampilkan empty state yang jujur saat tanpa data/tag dan fallback Senin–Jumat saat tanpa periode aktif', () => {
    render(
      <TestWrapper>
        <RecapVisualSection
          month="2026-11"
          today="2026-11-01" // Minggu 1 Nov -> belum ada hari wajib Senin–Jumat berjalan
          stats={{
            month: '2026-11',
            totalThisMonth: 0,
            totalAllTime: 0,
            loggedDates: [],
            tagDistribution: [],
            taggedLogCount: 0,
            untaggedLogCount: 0,
          }}
          isLoading={false}
          isError={false}
          onRetry={vi.fn()}
          calendarOverview={null}
        />
      </TestWrapper>,
    );

    expect(screen.getByText('Belum ada hari wajib berjalan')).toBeInTheDocument();
    expect(screen.queryByTestId('consistency-donut-percentage')).not.toBeInTheDocument();
    expect(screen.getByText(/Belum ada logbook pada November 2026/i)).toBeInTheDocument();
    expect(screen.getByText('Menggunakan jadwal bawaan Senin–Jumat')).toBeInTheDocument();
  });

  it('menampilkan state error dengan tombol muat ulang tanpa membuat halaman kosong', () => {
    const onRetry = vi.fn();
    render(
      <TestWrapper>
        <RecapVisualSection
          month="2026-11"
          today="2026-11-10"
          stats={undefined}
          isLoading={false}
          isError
          onRetry={onRetry}
          calendarOverview={null}
        />
      </TestWrapper>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      /Gagal memuat data Visual Produktivitas/i,
    );
    fireEvent.click(screen.getByRole('button', { name: /Muat Ulang Visual/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
