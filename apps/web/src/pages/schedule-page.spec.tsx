import type { CalendarOverview, ScheduleEvent } from '@daydone/shared';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTag, res, stubApi } from '../test/api-stub.js';
import { TestWrapper } from '../test/test-utils.js';
import { SchedulePage } from './schedule-page.js';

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

function makeEvent(overrides: Partial<ScheduleEvent> = {}): ScheduleEvent {
  return {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    title: 'Daily Standup',
    description: 'Bahas progres',
    location: 'Google Meet',
    startAt: '2027-01-05T09:00:00+07:00',
    endAt: '2027-01-05T10:00:00+07:00',
    timezone: 'Asia/Jakarta',
    allDay: false,
    status: 'SCHEDULED',
    reminderMinutes: 15,
    tags: [{ id: TAG_RAPAT.id, name: 'Rapat', slug: 'rapat', color: 'sky' }],
    createdAt: '2027-01-01T00:00:00.000Z',
    updatedAt: '2027-01-01T00:00:00.000Z',
    ...overrides,
  };
}

const ACTIVE_CALENDAR_OVERVIEW: CalendarOverview = {
  hasActivePeriod: true,
  fallbackMode: null,
  month: '2027-01',
  today: '2027-01-05',
  activePeriod: {
    id: 'period-1',
    name: 'Magang Sem 6',
    institution: 'PT Nusantara',
    startDate: '2027-01-01',
    endDate: '2027-03-31',
    workdays: [1, 2, 3, 4, 5],
    targetLogCount: null,
    isActive: true,
    createdAt: '2027-01-01T00:00:00.000Z',
    updatedAt: '2027-01-01T00:00:00.000Z',
  },
  todayStatus: {
    date: '2027-01-05',
    inPeriod: true,
    isRoutineWorkday: true,
    isRequired: false,
    kind: 'EXEMPT_STATUS',
    status: 'HOLIDAY',
    note: 'Cuti bersama',
  },
  dayStatuses: [
    {
      id: 'ds-1',
      periodId: 'period-1',
      date: '2027-01-05',
      status: 'HOLIDAY',
      note: 'Cuti bersama',
      createdAt: '2027-01-01T00:00:00.000Z',
      updatedAt: '2027-01-01T00:00:00.000Z',
    },
    {
      id: 'ds-2',
      periodId: 'period-1',
      date: '2027-01-06',
      status: 'WFH',
      note: null,
      createdAt: '2027-01-01T00:00:00.000Z',
      updatedAt: '2027-01-01T00:00:00.000Z',
    },
  ],
  monthSummary: {
    month: '2027-01',
    requiredDaysElapsed: 2,
    requiredDaysFilled: 2,
    totalLoggedDaysInMonth: 2,
    missingDates: [],
    exemptDaysCount: 1,
    wfhDaysCount: 1,
    extraWorkdaysCount: 0,
    completionRate: 100,
  },
  streakDays: 2,
  periodProgress: null,
};

function stubMatchMedia(isMobile: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: isMobile && query.includes('max-width: 767px'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

function renderSchedule(entry = '/schedule?view=week&date=2027-01-05') {
  return render(
    <TestWrapper initialEntries={[entry]} routePath="/schedule">
      <SchedulePage />
    </TestWrapper>,
  );
}

describe('SchedulePage (Minggu, Bulan, Agenda, Filter, Overlay, Mobile)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    // Selasa, 5 Januari 2027 pukul 09:30 lokal
    vi.setSystemTime(new Date(2027, 0, 5, 9, 30, 0));
    stubMatchMedia(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('menormalisasi parameter URL tidak valid tanpa mengirim filter buruk ke API', async () => {
    const fetchMock = stubApi({
      'GET /schedule/events': () => res([]),
      'GET /tags': () => res([TAG_BACKEND, TAG_RAPAT]),
      'GET /calendar/overview': () => res({ hasActivePeriod: false }),
    });

    renderSchedule(
      '/schedule?view=invalid&date=2027-02-31&tagId=bukan-uuid&status=UNKNOWN',
    );

    await screen.findByTestId('schedule-week-view');
    const eventCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/schedule/events'),
    );
    expect(eventCall).toBeDefined();
    const calledUrl = new URL(String(eventCall?.[0]));
    expect(calledUrl.searchParams.get('tagId')).toBeNull();
    expect(calledUrl.searchParams.get('status')).toBeNull();
  });

  it('view Minggu menampilkan grid Senin–Minggu, strip harian, kartu bertag & overlap, garis waktu, klik slot, dan overlay Kalender Magang', async () => {
    const events: ScheduleEvent[] = [
      makeEvent({
        id: 'ev-timed-1',
        title: 'Daily Standup',
        startAt: '2027-01-05T09:00:00+07:00',
        endAt: '2027-01-05T10:30:00+07:00',
      }),
      makeEvent({
        id: 'ev-timed-2',
        title: 'Sync API',
        startAt: '2027-01-05T09:30:00+07:00',
        endAt: '2027-01-05T10:30:00+07:00',
        status: 'DONE',
        tags: [],
      }),
      makeEvent({
        id: 'ev-allday',
        title: 'Sprint Planning',
        startAt: '2027-01-05T00:00:00+07:00',
        endAt: '2027-01-06T00:00:00+07:00',
        allDay: true,
      }),
    ];

    stubApi({
      'GET /schedule/events': () => res(events),
      'GET /tags': () => res([TAG_BACKEND, TAG_RAPAT]),
      'GET /calendar/overview': () => res(ACTIVE_CALENDAR_OVERVIEW),
      'GET /calendar/day-statuses': () =>
        res(ACTIVE_CALENDAR_OVERVIEW.dayStatuses),
    });

    renderSchedule('/schedule?view=week&date=2027-01-05');

    const weekView = await screen.findByTestId('schedule-week-view');
    expect(within(weekView).getByTestId('week-allday-strip')).toHaveTextContent(
      'Sprint Planning',
    );
    expect(within(weekView).getByTestId('week-current-time-line')).toBeInTheDocument();
    expect(
      within(weekView).getByRole('button', {
        name: /Daily Standup.*Terjadwal/i,
      }),
    ).toBeInTheDocument();
    expect(
      within(weekView).getByRole('button', { name: /Sync API.*Selesai/i }),
    ).toBeInTheDocument();

    // Konteks Kalender Magang (HOLIDAY) tampil informatif & tetap izinkan tambah jadwal
    expect(
      screen.getByTestId('selected-date-calendar-context'),
    ).toHaveTextContent(/Kalender Magang: Libur/i);

    // Klik slot jam 11:00 pada 5 Jan -> buka modal tambah dengan jam mulai 11:00
    const slotBtn = within(weekView).getByRole('button', {
      name: /Tambah jadwal pada Selasa, 5 Januari 2027 pukul 11:00/i,
    });
    fireEvent.click(slotBtn);

    const dialog = await screen.findByRole('dialog', {
      name: /Tambah Jadwal Kegiatan/i,
    });
    expect(within(dialog).getByLabelText(/Tanggal Mulai/i)).toHaveValue(
      '2027-01-05',
    );
    expect(within(dialog).getByLabelText(/Jam Mulai/i)).toHaveValue('11:00');
    expect(within(dialog).getByLabelText(/Jam Selesai/i)).toHaveValue('12:00');
  });

  it('view Bulan menampilkan grid 6 minggu (42 sel), query 6 minggu penuh, maks. 3 jadwal + "+N jadwal lainnya" yang membuka Agenda', async () => {
    const fourEventsOnJan5 = [1, 2, 3, 4].map((n) => {
      const startHour = String(7 + n).padStart(2, '0');
      const endHour = String(8 + n).padStart(2, '0');
      return makeEvent({
        id: `ev-${n}`,
        title: `Agenda ${n}`,
        startAt: `2027-01-05T${startHour}:00:00+07:00`,
        endAt: `2027-01-05T${endHour}:00:00+07:00`,
      });
    });

    const fetchMock = stubApi({
      'GET /schedule/events': () => res(fourEventsOnJan5),
      'GET /tags': () => res([TAG_RAPAT]),
      'GET /calendar/overview': () => res({ hasActivePeriod: false }),
    });

    renderSchedule('/schedule?view=month&date=2027-01-15');

    const monthView = await screen.findByTestId('schedule-month-view');
    // 42 sel (28 Des 2026 .. 7 Feb 2027)
    expect(within(monthView).getByTestId('month-cell-2026-12-28')).toBeInTheDocument();
    expect(within(monthView).getByTestId('month-cell-2027-02-07')).toBeInTheDocument();

    // Query mencakup seluruh grid 6 minggu terlihat
    const eventCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/schedule/events'),
    );
    const calledUrl = new URL(String(eventCall?.[0]));
    expect(calledUrl.searchParams.get('from')).toBe('2026-12-28T00:00:00+07:00');
    expect(calledUrl.searchParams.get('to')).toBe('2027-02-08T00:00:00+07:00');

    // Maks 3 jadwal terlihat di sel 5 Jan + tombol "+1 jadwal lainnya"
    const jan5Cell = within(monthView).getByTestId('month-cell-2027-01-05');
    expect(within(jan5Cell).getByText('Agenda 1')).toBeInTheDocument();
    expect(within(jan5Cell).getByText('Agenda 3')).toBeInTheDocument();
    expect(within(jan5Cell).queryByText('Agenda 4')).not.toBeInTheDocument();

    fireEvent.click(within(jan5Cell).getByRole('button', { name: '+1 jadwal lainnya' }));

    // Beralih ke tampilan Agenda yang menampilkan seluruh 4 agenda
    const agendaView = await screen.findByTestId('schedule-agenda-view');
    expect(within(agendaView).getByText('Agenda 4')).toBeInTheDocument();
  });

  it('pada viewport mobile otomatis memakai tampilan Agenda yang nyaman tanpa grid 7 kolom sempit dan menyediakan panel filter collapsible', async () => {
    stubMatchMedia(true);
    stubApi({
      'GET /schedule/events': () => res([makeEvent({ title: 'Demo Mobile' })]),
      'GET /tags': () => res([TAG_RAPAT]),
      'GET /calendar/overview': () => res({}, 500), // gagal kalender tidak merusak jadwal!
    });

    renderSchedule('/schedule?date=2027-01-05');

    const agendaView = await screen.findByTestId('schedule-agenda-view');
    expect(within(agendaView).getByText('Demo Mobile')).toBeInTheDocument();
    expect(screen.queryByTestId('schedule-week-view')).not.toBeInTheDocument();

    const toggleBtn = screen.getByRole('button', { name: /Kalender & Filter/i });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
  });

  it('menampilkan error state dengan tombol coba lagi bila API jadwal gagal tanpa membuat header halaman blank', async () => {
    const fetchMock = stubApi({
      'GET /schedule/events': () => res({ message: 'Server error' }, 500),
      'GET /tags': () => res([]),
      'GET /calendar/overview': () => res({ hasActivePeriod: false }),
    });

    renderSchedule('/schedule?view=agenda&date=2027-01-05');

    expect(
      await screen.findByText(/Gagal Memuat Jadwal/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Jadwal Kegiatan' }),
    ).toBeInTheDocument();

    const beforeRetryCount = fetchMock.mock.calls.filter(([url]) =>
      String(url).includes('/schedule/events'),
    ).length;
    fireEvent.click(screen.getByRole('button', { name: /Coba Lagi/i }));

    await waitFor(() => {
      const afterRetryCount = fetchMock.mock.calls.filter(([url]) =>
        String(url).includes('/schedule/events'),
      ).length;
      expect(afterRetryCount).toBeGreaterThan(beforeRetryCount);
    });
  });
});
