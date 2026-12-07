import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '../test/test-utils.js';
import { useCreateTag, useDeleteTag, useTags, useUpdateTag } from './tags.js';

const KEYS = {
  tags: ['tags'],
  list: ['logs', 'list', { page: 1 }],
  detail: ['logs', 'detail', 'log-1'],
  stats: ['logs', 'stats', '2026-11'],
};

function setup(options: { seed?: boolean } = {}) {
  const { seed = true } = options;
  const queryClient = createTestQueryClient();
  if (seed) {
    for (const key of Object.values(KEYS)) queryClient.setQueryData(key, {});
  }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const invalidated = (key: readonly unknown[]) =>
    queryClient.getQueryState(key)?.isInvalidated ?? false;
  return { wrapper, invalidated };
}

function stubFetch(body: unknown, status = 200) {
  const fetchMock = vi
    .fn()
    .mockResolvedValue({ ok: true, status, json: async () => body });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const TAG = {
  id: 'tag-1',
  name: 'Fix Bug',
  slug: 'fix-bug',
  color: 'amber',
  keywords: ['fix'],
  logCount: 0,
  createdAt: '2026-11-02T08:00:00.000Z',
  updatedAt: '2026-11-02T08:00:00.000Z',
};

describe('tags API hooks', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('useTags memanggil GET /tags dan mengembalikan daftar', async () => {
    const fetchMock = stubFetch([TAG]);
    const { wrapper } = setup({ seed: false });
    const { result } = renderHook(() => useTags(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/tags$/);
    expect(result.current.data).toEqual([TAG]);
  });

  it('useCreateTag: POST /tags dengan payload DTO dan invalidasi tags + logs', async () => {
    const fetchMock = stubFetch(TAG, 201);
    const { wrapper, invalidated } = setup();
    const { result } = renderHook(() => useCreateTag(), { wrapper });

    await act(() =>
      result.current.mutateAsync({
        name: 'Fix Bug',
        color: 'amber',
        keywords: ['fix'],
      }),
    );

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/tags$/);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      name: 'Fix Bug',
      color: 'amber',
      keywords: ['fix'],
    });
    expect(invalidated(KEYS.tags)).toBe(true);
    expect(invalidated(KEYS.list)).toBe(true);
    expect(invalidated(KEYS.stats)).toBe(true);
  });

  it('useUpdateTag: PATCH /tags/:id dan invalidasi tags + logs (detail & list)', async () => {
    const fetchMock = stubFetch(TAG);
    const { wrapper, invalidated } = setup();
    const { result } = renderHook(() => useUpdateTag(), { wrapper });

    await act(() =>
      result.current.mutateAsync({ id: 'tag-1', dto: { color: 'lilac' } }),
    );

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/tags\/tag-1$/);
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body)).toEqual({ color: 'lilac' });
    expect(invalidated(KEYS.tags)).toBe(true);
    expect(invalidated(KEYS.detail)).toBe(true);
    expect(invalidated(KEYS.list)).toBe(true);
  });

  it('useDeleteTag: DELETE /tags/:id (204) dan invalidasi tags + logs', async () => {
    const fetchMock = stubFetch(undefined, 204);
    const { wrapper, invalidated } = setup();
    const { result } = renderHook(() => useDeleteTag(), { wrapper });

    await act(() => result.current.mutateAsync('tag-1'));

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/tags\/tag-1$/);
    expect(init.method).toBe('DELETE');
    expect(invalidated(KEYS.tags)).toBe(true);
    expect(invalidated(KEYS.list)).toBe(true);
  });

  it('mutasi gagal tidak meng-invalidasi cache', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({ code: 'TAG_NAME_CONFLICT', message: 'dup' }),
      }),
    );
    const { wrapper, invalidated } = setup();
    const { result } = renderHook(() => useCreateTag(), { wrapper });

    await act(async () => {
      await result.current
        .mutateAsync({ name: 'Fix Bug', color: 'amber', keywords: [] })
        .catch(() => undefined);
    });

    expect(invalidated(KEYS.tags)).toBe(false);
    expect(invalidated(KEYS.list)).toBe(false);
  });
});
