import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '../test/test-utils.js';
import {
  useCreateLog,
  useDeleteLog,
  useLogsList,
  useUpdateLog,
} from './logs.js';

const STATS_KEY = ['logs', 'stats', '2026-11'];

function setup() {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(STATS_KEY, {
    month: '2026-11',
    totalThisMonth: 1,
    totalAllTime: 1,
    loggedDates: ['2026-11-02'],
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const isStatsInvalidated = () =>
    queryClient.getQueryState(STATS_KEY)?.isInvalidated ?? false;
  return { wrapper, isStatsInvalidated };
}

function stubFetch(body: unknown, status = 200) {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: true, status, json: async () => body }),
  );
}

describe('Invalidasi query stats setelah mutasi logbook', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('membuat logbook meng-invalidasi stats', async () => {
    stubFetch({ id: 'log-1' }, 201);
    const { wrapper, isStatsInvalidated } = setup();
    const { result } = renderHook(() => useCreateLog(), { wrapper });

    await act(() =>
      result.current.mutateAsync({ date: '2026-11-03', description: 'Tes' }),
    );

    expect(isStatsInvalidated()).toBe(true);
  });

  it('mengubah logbook meng-invalidasi stats', async () => {
    stubFetch({ id: 'log-1' });
    const { wrapper, isStatsInvalidated } = setup();
    const { result } = renderHook(() => useUpdateLog('log-1'), { wrapper });

    await act(() => result.current.mutateAsync({ date: '2026-11-04' }));

    expect(isStatsInvalidated()).toBe(true);
  });

  it('menghapus logbook meng-invalidasi stats', async () => {
    stubFetch(undefined, 204);
    const { wrapper, isStatsInvalidated } = setup();
    const { result } = renderHook(() => useDeleteLog(), { wrapper });

    await act(() => result.current.mutateAsync('log-1'));

    expect(isStatsInvalidated()).toBe(true);
  });
});

describe('Dukungan tag pada hooks logbook', () => {
  const TAG_ID = '33333333-3333-4333-8333-333333333333';

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('useLogsList menambahkan ?tagId= ke URL dan kombinatif dengan filter lain', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const { wrapper } = setup();

    const { result } = renderHook(
      () =>
        useLogsList({
          page: 2,
          limit: 10,
          search: ' login ',
          from: '2026-11-01',
          to: '2026-11-30',
          tagId: TAG_ID,
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.searchParams.get('tagId')).toBe(TAG_ID);
    expect(url.searchParams.get('search')).toBe('login');
    expect(url.searchParams.get('page')).toBe('2');
    expect(url.searchParams.get('from')).toBe('2026-11-01');
  });

  it('useLogsList tanpa tagId tidak mengirim parameter tagId', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const { wrapper } = setup();

    const { result } = renderHook(() => useLogsList({ page: 1 }), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchMock.mock.calls[0][0]).not.toContain('tagId');
  });

  it('queryKey memuat tagId: tag berbeda = cache berbeda (dua request)', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
      }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const { wrapper } = setup();

    const { result, rerender } = renderHook(
      ({ tagId }: { tagId?: string }) => useLogsList({ page: 1, tagId }),
      { wrapper, initialProps: { tagId: undefined as string | undefined } },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    rerender({ tagId: TAG_ID });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock.mock.calls[1][0]).toContain(`tagId=${TAG_ID}`);
  });

  it('useLogsList tidak memanggil API bila options.enabled bernilai false', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { wrapper } = setup();

    const { result } = renderHook(
      () => useLogsList({ page: 1, tagId: TAG_ID }, { enabled: false }),
      { wrapper },
    );

    expect(result.current.fetchStatus).toBe('idle');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('useCreateLog meneruskan tagIds (termasuk []) apa adanya ke body POST', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: 'log-1' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const { wrapper } = setup();
    const { result } = renderHook(() => useCreateLog(), { wrapper });

    await act(() =>
      result.current.mutateAsync({
        date: '2026-11-03',
        description: 'Fix bug',
        tagIds: [TAG_ID],
      }),
    );
    await act(() =>
      result.current.mutateAsync({
        date: '2026-11-04',
        description: 'Tanpa tag',
        tagIds: [],
      }),
    );

    expect(JSON.parse(fetchMock.mock.calls[0][1].body).tagIds).toEqual([TAG_ID]);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).tagIds).toEqual([]);
  });

  it('useUpdateLog meneruskan tagIds dan autoTag ke body PATCH', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: 'log-1' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const { wrapper } = setup();
    const { result } = renderHook(() => useUpdateLog('log-1'), { wrapper });

    await act(() => result.current.mutateAsync({ tagIds: [TAG_ID] }));
    await act(() => result.current.mutateAsync({ autoTag: true }));

    expect(fetchMock.mock.calls[0][1].method).toBe('PATCH');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      tagIds: [TAG_ID],
    });
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      autoTag: true,
    });
  });
});