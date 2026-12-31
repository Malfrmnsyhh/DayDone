import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { res, stubApi } from '../test/api-stub.js';
import { TestWrapper } from '../test/test-utils.js';
import { RecapPage } from './recap-page.js';

const ACTIVE_OVERVIEW = {
  hasActivePeriod: true,
  fallbackMode: null,
  month: '2026-11',
  today: '2026-11-09',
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
    date: '2026-11-09',
    inPeriod: true,
    isRoutineWorkday: true,
    isRequired: true,
    status: null,
    note: null,
    kind: 'REQUIRED_WORKDAY',
  },
  dayStatuses: [
    {
      id: '33333333-3333-4333-8333-333333333333',
      periodId: '22222222-2222-4222-8222-222222222222',
      date: '2026-11-03',
      status: 'HOLIDAY',
      note: 'Libur nasional',
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    },
    {
      id: '44444444-4444-4444-8444-444444444444',
      periodId: '22222222-2222-4222-8222-222222222222',
      date: '2026-11-06',
      status: 'WFH',
      note: 'WFH Jumat',
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    },
  ],
  monthSummary: {
    month: '2026-11',
    requiredDaysElapsed: 5,
    requiredDaysFilled: 4,
    totalLoggedDaysInMonth: 4,
    missingDates: ['2026-11-09'],
    exemptDaysCount: 1,
    wfhDaysCount: 1,
    extraWorkdaysCount: 0,
    completionRate: 80,
  },
  streakDays: 4,
  periodProgress: {
    totalRequiredDays: 14,
    requiredDaysElapsed: 5,
    requiredDaysFilled: 4,
    remainingRequiredDays: 9,
    remainingCalendarDays: 11,
    targetLogCount: 14,
    completionRate: 29,
  },
};

describe('RecapPage — Integrasi Kalender Magang', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 9, 10, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('menampilkan penanda status khusus di kalender Rekap, memakai missingDates kalender, dan mendukung upsert serta hapus status tanggal', async () => {
    const fetchMock = stubApi({
      'GET /logs/stats': () =>
        res({
          month: '2026-11',
          totalThisMonth: 4,
          totalAllTime: 20,
          loggedDates: ['2026-11-02', '2026-11-04', '2026-11-05', '2026-11-06'],
        }),
      'GET /calendar/overview': () => res(ACTIVE_OVERVIEW),
      'PUT /calendar/day-statuses/2026-11-03': () =>
        res({
          ...ACTIVE_OVERVIEW.dayStatuses[0],
          status: 'LEAVE',
          note: 'Cuti keluarga',
        }),
      'DELETE /calendar/day-statuses/2026-11-03': () => res(null, 204),
    });

    render(
      <TestWrapper initialEntries={['/recap']} routePath="/recap">
        <RecapPage />
      </TestWrapper>,
    );

    expect(await screen.findByText('Magang Semester 7')).toBeInTheDocument();
    expect(screen.getByText('Hari wajib tanpa logbook')).toBeInTheDocument();
    expect(screen.getByText(/4\/5 hari wajib terisi \(80%\)/i)).toBeInTheDocument();

    // Tanggal 3 Nov (HOLIDAY) tidak masuk daftar hari kosong (hanya 9 Nov)
    const missingList = screen.getByRole('list', { name: 'Hari kerja tanpa logbook' });
    expect(within(missingList).getAllByRole('link')).toHaveLength(1);
    expect(within(missingList).getByRole('link')).toHaveAttribute(
      'href',
      '/logs/new?date=2026-11-09',
    );

    // Klik tanggal 3 Nov (berstatus Libur) -> buka dialog status & tetap menyediakan tautan Tulis Logbook
    const holidayBtn = screen.getByRole('button', {
      name: /3 November 2026 — Libur \(Libur nasional\)/i,
    });
    fireEvent.click(holidayBtn);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('link', { name: /Tulis Logbook/i })).toHaveAttribute(
      'href',
      '/logs/new?date=2026-11-03',
    );

    // Ubah ke Cuti + catatan baru lalu simpan (PUT)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cuti' }));
    fireEvent.change(within(dialog).getByLabelText(/Catatan Singkat/i), {
      target: { value: 'Cuti keluarga' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Simpan Status' }));

    await waitFor(() => {
      const putCall = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).includes('/calendar/day-statuses/2026-11-03') &&
          (init as RequestInit | undefined)?.method === 'PUT',
      );
      expect(putCall).toBeDefined();
      expect(JSON.parse(String((putCall![1] as RequestInit).body))).toEqual({
        status: 'LEAVE',
        note: 'Cuti keluarga',
        periodId: ACTIVE_OVERVIEW.activePeriod.id,
      });
    });

    // Buka lagi dan hapus status (DELETE)
    fireEvent.click(
      screen.getByRole('button', {
        name: /3 November 2026 — Libur \(Libur nasional\)/i,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Hapus Status' }));

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) =>
            String(url).includes('/calendar/day-statuses/2026-11-03') &&
            (init as RequestInit | undefined)?.method === 'DELETE',
        ),
      ).toBe(true);
    });
  });

  it('fallback ke perhitungan Senin–Jumat lama bila tidak ada periode aktif', async () => {
    stubApi({
      'GET /logs/stats': () =>
        res({
          month: '2026-11',
          totalThisMonth: 1,
          totalAllTime: 1,
          loggedDates: ['2026-11-02'],
        }),
      'GET /calendar/overview': () =>
        res({
          hasActivePeriod: false,
          fallbackMode: 'WEEKDAYS_MON_FRI',
          month: '2026-11',
          today: '2026-11-09',
          activePeriod: null,
          todayStatus: null,
          dayStatuses: [],
          monthSummary: null,
          streakDays: null,
          periodProgress: null,
        }),
    });

    render(
      <TestWrapper initialEntries={['/recap']} routePath="/recap">
        <RecapPage />
      </TestWrapper>,
    );

    expect(
      await screen.findByText('Hari kerja (Sen–Jum) tanpa logbook'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Kalender Magang Aktif')).not.toBeInTheDocument();
    expect(
      screen.getByTestId('recap-visual-productivity-section'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Menggunakan jadwal bawaan Senin–Jumat'),
    ).toBeInTheDocument();
  });

  it('menempatkan section Visual Produktivitas setelah kartu ringkasan dan sebelum kalender kehadiran', async () => {
    stubApi({
      'GET /logs/stats': () =>
        res({
          month: '2026-11',
          totalThisMonth: 4,
          totalAllTime: 20,
          loggedDates: ['2026-11-02', '2026-11-04', '2026-11-05', '2026-11-06'],
          taggedLogCount: 3,
          untaggedLogCount: 1,
          tagDistribution: [
            {
              tagId: 'tag-1',
              name: 'Feature',
              slug: 'feature',
              color: 'periwinkle',
              logCount: 3,
            },
          ],
        }),
      'GET /calendar/overview': () => res(ACTIVE_OVERVIEW),
    });

    render(
      <TestWrapper initialEntries={['/recap']} routePath="/recap">
        <RecapPage />
      </TestWrapper>,
    );

    const visualSection = await screen.findByTestId(
      'recap-visual-productivity-section',
    );
    const summaryLabel = screen.getByText('Hari wajib tanpa logbook');
    const calendarHeading = screen.getByText(/Kalender Kehadiran November 2026/i);

    // Urutan DOM: kartu ringkasan -> Visual Produktivitas -> Kalender Kehadiran
    expect(
      Boolean(
        summaryLabel.compareDocumentPosition(visualSection) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);
    expect(
      Boolean(
        visualSection.compareDocumentPosition(calendarHeading) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);
    expect(within(visualSection).getByText('Feature')).toBeInTheDocument();
    expect(
      within(visualSection).getByText('1 logbook tanpa tag'),
    ).toBeInTheDocument();
  });
});
