import type { ScheduleEvent } from '@daydone/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { res, stubApi } from '../../test/api-stub.js';
import { TestWrapper } from '../../test/test-utils.js';
import { TodayScheduleCard } from './today-schedule-card.js';

function makeEvent(id: string, title: string, start: string, end: string): ScheduleEvent {
  return {
    id,
    title,
    description: null,
    location: null,
    startAt: start,
    endAt: end,
    timezone: 'Asia/Jakarta',
    allDay: false,
    status: 'SCHEDULED',
    reminderMinutes: null,
    tags: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Rapat',
        slug: 'rapat',
        color: 'sky',
      },
    ],
    createdAt: '2027-01-01T00:00:00.000Z',
    updatedAt: '2027-01-01T00:00:00.000Z',
  };
}

describe('TodayScheduleCard (Beranda)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    // 5 Jan 2027 09:30 WIB = 02:30 UTC
    vi.setSystemTime(new Date('2027-01-05T02:30:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('menampilkan maksimal 3 jadwal hari ini, menonjolkan yang sedang berlangsung, dan tautan ke /schedule', async () => {
    const events = [
      makeEvent('e1', 'Standup Berlangsung', '2027-01-05T09:00:00+07:00', '2027-01-05T10:00:00+07:00'),
      makeEvent('e2', 'Review Kode', '2027-01-05T11:00:00+07:00', '2027-01-05T12:00:00+07:00'),
      makeEvent('e3', 'Demo Sprint', '2027-01-05T14:00:00+07:00', '2027-01-05T15:00:00+07:00'),
      makeEvent('e4', 'Agenda Keempat', '2027-01-05T16:00:00+07:00', '2027-01-05T17:00:00+07:00'),
    ];
    stubApi({ 'GET /schedule/events': () => res(events) });

    render(
      <TestWrapper>
        <TodayScheduleCard today="2027-01-05" />
      </TestWrapper>,
    );

    expect(await screen.findByText('Standup Berlangsung')).toBeInTheDocument();
    expect(screen.getByText('Sedang berlangsung')).toBeInTheDocument();
    expect(screen.getByText('Review Kode')).toBeInTheDocument();
    expect(screen.getByText('Demo Sprint')).toBeInTheDocument();
    expect(screen.queryByText('Agenda Keempat')).not.toBeInTheDocument();
    expect(screen.getByText('+1 jadwal lainnya hari ini')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Buka Jadwal/i }),
    ).toHaveAttribute('href', '/schedule?date=2027-01-05');
  });

  it('menampilkan empty state yang mengajak membuat jadwal pertama', async () => {
    stubApi({ 'GET /schedule/events': () => res([]) });

    render(
      <TestWrapper>
        <TodayScheduleCard today="2027-01-05" />
      </TestWrapper>,
    );

    expect(
      await screen.findByText(/Belum ada jadwal hari ini/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Buat Jadwal Pertama/i }),
    ).toHaveAttribute('href', '/schedule?date=2027-01-05');
  });

  it('menampilkan error state aman dengan tombol Muat Ulang tanpa merusak halaman', async () => {
    const fetchMock = stubApi({
      'GET /schedule/events': () => res({ message: 'Gagal' }, 500),
    });

    render(
      <TestWrapper>
        <TodayScheduleCard today="2027-01-05" />
      </TestWrapper>,
    );

    expect(
      await screen.findByText(/Gagal memuat jadwal hari ini/i),
    ).toBeInTheDocument();

    const callsBefore = fetchMock.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: /Muat Ulang/i }));
    await waitFor(() =>
      expect(fetchMock.mock.calls.length).toBeGreaterThan(callsBefore),
    );
  });
});
