import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { res, stubApi } from '../test/api-stub.js';
import { TestWrapper } from '../test/test-utils.js';
import { DashboardPage } from './dashboard-page.js';

describe('DashboardPage — Integrasi Kalender Magang', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    // Senin, 9 November 2026
    vi.setSystemTime(new Date(2026, 10, 9, 10, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('menampilkan status Libur hari ini tanpa mengunci CTA logbook, serta memakai streak, progress, dan hari kosong kalender', async () => {
    stubApi({
      'GET /logs/stats': () =>
        res({
          month: '2026-11',
          totalThisMonth: 4,
          totalAllTime: 24,
          loggedDates: ['2026-11-02', '2026-11-04', '2026-11-05', '2026-11-06'],
        }),
      'GET /logs/by-date/2026-11-09': () => res({}, 404),
      'GET /logs': () =>
        res({
          data: [],
          meta: { page: 1, limit: 5, total: 24, totalPages: 5 },
        }),
      'GET /calendar/overview': () =>
        res({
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
            isRequired: false,
            status: 'HOLIDAY',
            note: 'Libur nasional',
            kind: 'EXEMPT_STATUS',
          },
          dayStatuses: [
            {
              id: '33333333-3333-4333-8333-333333333333',
              periodId: '22222222-2222-4222-8222-222222222222',
              date: '2026-11-03',
              status: 'HOLIDAY',
              note: 'Libur kampus',
              createdAt: '2026-11-01T00:00:00.000Z',
              updatedAt: '2026-11-01T00:00:00.000Z',
            },
            {
              id: '44444444-4444-4444-8444-444444444444',
              periodId: '22222222-2222-4222-8222-222222222222',
              date: '2026-11-09',
              status: 'HOLIDAY',
              note: 'Libur nasional',
              createdAt: '2026-11-01T00:00:00.000Z',
              updatedAt: '2026-11-01T00:00:00.000Z',
            },
          ],
          monthSummary: {
            month: '2026-11',
            requiredDaysElapsed: 4,
            requiredDaysFilled: 4,
            totalLoggedDaysInMonth: 4,
            missingDates: [],
            exemptDaysCount: 2,
            wfhDaysCount: 0,
            extraWorkdaysCount: 0,
            completionRate: 100,
          },
          streakDays: 4,
          periodProgress: {
            totalRequiredDays: 13,
            requiredDaysElapsed: 4,
            requiredDaysFilled: 4,
            remainingRequiredDays: 9,
            remainingCalendarDays: 11,
            targetLogCount: 14,
            completionRate: 29,
          },
        }),
    });

    render(
      <TestWrapper>
        <DashboardPage />
      </TestWrapper>,
    );

    // Status hari ini tampil Libur, namun CTA menulis logbook tetap tersedia
    expect(
      await screen.findByText('Hari Ini Berstatus Libur'),
    ).toBeInTheDocument();
    expect(screen.getByText('Libur · Tidak Wajib')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Tulis Logbook Sekarang/i }),
    ).toHaveAttribute('href', '/logs/new');

    // Progress, streak, dan hari kosong mengikuti Kalender Magang (bukan Senin–Jumat)
    expect(screen.getByText('4/4 hari wajib')).toBeInTheDocument();
    expect(screen.getByText('Streak 4 hari')).toBeInTheDocument();
    expect(screen.getByText('Tidak ada hari wajib kosong')).toBeInTheDocument();
    expect(
      screen.getByText(/Progress periode: 4\/13 hari wajib terisi/i),
    ).toBeInTheDocument();
  });

  it('menampilkan konteks WFH wajib logbook pada Hero hari ini', async () => {
    stubApi({
      'GET /logs/stats': () =>
        res({
          month: '2026-11',
          totalThisMonth: 1,
          totalAllTime: 1,
          loggedDates: ['2026-11-06'],
        }),
      'GET /logs/by-date/2026-11-09': () => res({}, 404),
      'GET /logs': () =>
        res({
          data: [],
          meta: { page: 1, limit: 5, total: 1, totalPages: 1 },
        }),
      'GET /calendar/overview': () =>
        res({
          hasActivePeriod: true,
          fallbackMode: null,
          month: '2026-11',
          today: '2026-11-09',
          activePeriod: {
            id: '22222222-2222-4222-8222-222222222222',
            name: 'Magang Semester 7',
            institution: null,
            startDate: '2026-11-06',
            endDate: '2026-11-20',
            workdays: [1, 2, 3, 4, 5],
            targetLogCount: null,
            isActive: true,
            createdAt: '2026-11-01T00:00:00.000Z',
            updatedAt: '2026-11-01T00:00:00.000Z',
          },
          todayStatus: {
            date: '2026-11-09',
            inPeriod: true,
            isRoutineWorkday: true,
            isRequired: true,
            status: 'WFH',
            note: 'WFH Senin',
            kind: 'REQUIRED_STATUS',
          },
          dayStatuses: [
            {
              id: '55555555-5555-4555-8555-555555555555',
              periodId: '22222222-2222-4222-8222-222222222222',
              date: '2026-11-09',
              status: 'WFH',
              note: 'WFH Senin',
              createdAt: '2026-11-01T00:00:00.000Z',
              updatedAt: '2026-11-01T00:00:00.000Z',
            },
          ],
          monthSummary: {
            month: '2026-11',
            requiredDaysElapsed: 2,
            requiredDaysFilled: 1,
            totalLoggedDaysInMonth: 1,
            missingDates: ['2026-11-09'],
            exemptDaysCount: 0,
            wfhDaysCount: 1,
            extraWorkdaysCount: 0,
            completionRate: 50,
          },
          streakDays: 1,
          periodProgress: {
            totalRequiredDays: 11,
            requiredDaysElapsed: 2,
            requiredDaysFilled: 1,
            remainingRequiredDays: 9,
            remainingCalendarDays: 11,
            targetLogCount: null,
            completionRate: 9,
          },
        }),
    });

    render(
      <TestWrapper>
        <DashboardPage />
      </TestWrapper>,
    );

    expect(
      await screen.findByText('Belum Mengisi Logbook Hari Ini'),
    ).toBeInTheDocument();
    expect(screen.getByText('WFH · Wajib Logbook')).toBeInTheDocument();
    expect(screen.getByText('1/2 hari wajib')).toBeInTheDocument();
    expect(screen.getByText('1 hari belum diisi')).toBeInTheDocument();
  });
});
