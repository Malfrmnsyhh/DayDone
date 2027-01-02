import type { ScheduleEvent } from '@daydone/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { res, stubApi } from '../test/api-stub.js';
import { createTestQueryClient } from '../test/test-utils.js';
import {
  isValidScheduleQueryWindow,
  SCHEDULE_QUERY_KEY,
  useCreateScheduleEvent,
  useDeleteScheduleEvent,
  useScheduleEvents,
  useTodayScheduleEvents,
  useUpdateScheduleEvent,
  useUpdateScheduleEventStatus,
} from './schedule.js';

const EVENT_ID = '11111111-1111-4111-8111-111111111111';
const TAG_ID = '22222222-2222-4222-8222-222222222222';

const SAMPLE_EVENT: ScheduleEvent = {
  id: EVENT_ID,
  title: 'Daily Standup',
  description: 'Review sprint',
  location: 'Google Meet',
  startAt: '2027-01-05T02:00:00.000Z',
  endAt: '2027-01-05T03:00:00.000Z',
  timezone: 'Asia/Jakarta',
  allDay: false,
  status: 'SCHEDULED',
  reminderMinutes: 15,
  tags: [{ id: TAG_ID, name: 'Rapat', slug: 'rapat', color: 'sky' }],
  createdAt: '2027-01-01T00:00:00.000Z',
  updatedAt: '2027-01-01T00:00:00.000Z',
};

function makeWrapper() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

describe('schedule API client & React Query hooks', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('memvalidasi rentang query tidak kosong, from < to, dan tidak melebihi 62 hari', () => {
    expect(
      isValidScheduleQueryWindow(
        '2027-01-01T00:00:00+07:00',
        '2027-01-08T00:00:00+07:00',
      ),
    ).toBe(true);
    expect(
      isValidScheduleQueryWindow(
        '2027-01-01T00:00:00+07:00',
        '2027-01-01T00:00:00+07:00',
      ),
    ).toBe(false);
    expect(
      isValidScheduleQueryWindow(
        '2027-01-01T00:00:00Z',
        '2027-03-06T00:00:00Z', // 64 hari > 62 hari
      ),
    ).toBe(false);
  });

  it('useScheduleEvents mengirim from, to, status, dan tagId sesuai kontrak API', async () => {
    const fetchMock = stubApi({
      'GET /schedule/events': () => res([SAMPLE_EVENT]),
    });
    const { wrapper } = makeWrapper();

    const { result } = renderHook(
      () =>
        useScheduleEvents({
          from: '2027-01-04T00:00:00+07:00',
          to: '2027-01-11T00:00:00+07:00',
          status: 'SCHEDULED',
          tagId: TAG_ID,
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([SAMPLE_EVENT]);

    const calledUrl = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(calledUrl.pathname).toBe('/api/v1/schedule/events');
    expect(calledUrl.searchParams.get('from')).toBe('2027-01-04T00:00:00+07:00');
    expect(calledUrl.searchParams.get('to')).toBe('2027-01-11T00:00:00+07:00');
    expect(calledUrl.searchParams.get('status')).toBe('SCHEDULED');
    expect(calledUrl.searchParams.get('tagId')).toBe(TAG_ID);
  });

  it('useScheduleEvents tidak menembak API bila rentang > 62 hari', async () => {
    const fetchMock = stubApi({
      'GET /schedule/events': () => res([SAMPLE_EVENT]),
    });
    const { wrapper } = makeWrapper();

    const { result } = renderHook(
      () =>
        useScheduleEvents({
          from: '2027-01-01T00:00:00Z',
          to: '2027-04-01T00:00:00Z',
        }),
      { wrapper },
    );

    expect(result.current.fetchStatus).toBe('idle');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('mutasi create, update, updateStatus, dan delete menginvalidasi seluruh query schedule (termasuk Beranda)', async () => {
    const fetchMock = stubApi({
      'GET /schedule/events': () => res([SAMPLE_EVENT]),
      'POST /schedule/events': () => res(SAMPLE_EVENT, 201),
      [`PATCH /schedule/events/${EVENT_ID}`]: () =>
        res({ ...SAMPLE_EVENT, title: 'Updated' }),
      [`PATCH /schedule/events/${EVENT_ID}/status`]: () =>
        res({ ...SAMPLE_EVENT, status: 'DONE' }),
      [`DELETE /schedule/events/${EVENT_ID}`]: () => res({}, 204),
    });

    const { queryClient, wrapper } = makeWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    // Aktifkan kedua query (daftar + kartu hari ini Beranda)
    const { result: listHook } = renderHook(
      () =>
        useScheduleEvents({
          from: '2027-01-04T00:00:00+07:00',
          to: '2027-01-11T00:00:00+07:00',
        }),
      { wrapper },
    );
    const { result: todayHook } = renderHook(
      () =>
        useTodayScheduleEvents({
          from: '2027-01-05T00:00:00+07:00',
          to: '2027-01-06T00:00:00+07:00',
        }),
      { wrapper },
    );
    await waitFor(() => {
      expect(listHook.current.isSuccess).toBe(true);
      expect(todayHook.current.isSuccess).toBe(true);
    });

    const { result: createHook } = renderHook(() => useCreateScheduleEvent(), {
      wrapper,
    });
    const { result: updateHook } = renderHook(() => useUpdateScheduleEvent(), {
      wrapper,
    });
    const { result: statusHook } = renderHook(
      () => useUpdateScheduleEventStatus(),
      { wrapper },
    );
    const { result: deleteHook } = renderHook(() => useDeleteScheduleEvent(), {
      wrapper,
    });

    await act(async () => {
      await createHook.current.mutateAsync({
        title: 'Daily Standup',
        startAt: '2027-01-05T09:00:00+07:00',
        endAt: '2027-01-05T10:00:00+07:00',
        timezone: 'Asia/Jakarta',
        allDay: false,
        tagIds: [TAG_ID],
      });
    });

    await act(async () => {
      await updateHook.current.mutateAsync({
        id: EVENT_ID,
        dto: { title: 'Updated' },
      });
    });

    await act(async () => {
      await statusHook.current.mutateAsync({
        id: EVENT_ID,
        dto: { status: 'DONE' },
      });
    });

    await act(async () => {
      await deleteHook.current.mutateAsync(EVENT_ID);
    });

    const scheduleInvalidations = invalidateSpy.mock.calls.filter(
      ([arg]) =>
        Array.isArray((arg as { queryKey?: unknown })?.queryKey) &&
        (arg as { queryKey: readonly unknown[] }).queryKey[0] ===
          SCHEDULE_QUERY_KEY[0],
    );
    expect(scheduleInvalidations).toHaveLength(4);

    // Pastikan GET dipicu ulang pada kedua query setelah mutasi
    const getCalls = fetchMock.mock.calls.filter(
      ([, init]) => ((init as RequestInit | undefined)?.method ?? 'GET') === 'GET',
    );
    expect(getCalls.length).toBeGreaterThan(2);
  });
});
