import type { TagItem } from '@daydone/shared';
import { vi } from 'vitest';

/** Respons fetch palsu bergaya `Response` minimal. */
export function res(body: unknown, status = 200) {
  return { ok: status < 400, status, json: async () => body };
}

/**
 * Router fetch sederhana untuk test: kunci "METHOD /path" (tanpa prefix /api/v1
 * dan tanpa query) -> fungsi pembuat respons. Rute tak dikenal membalas `{}`.
 */
export function stubApi(routes: Record<string, (url: string) => unknown>) {
  const fetchMock = vi
    .fn()
    .mockImplementation(async (url: string, init?: RequestInit) => {
      const method = (init?.method ?? 'GET').toUpperCase();
      const path = new URL(url).pathname.replace('/api/v1', '');
      const handler = routes[`${method} ${path}`];
      return handler ? handler(url) : res({});
    });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** Daftar metode HTTP yang pernah dipanggil pada fetchMock. */
export function calledMethods(fetchMock: ReturnType<typeof vi.fn>): string[] {
  return fetchMock.mock.calls.map(([, init]) =>
    ((init as RequestInit | undefined)?.method ?? 'GET').toUpperCase(),
  );
}

export function makeTag(i: number, overrides: Partial<TagItem> = {}): TagItem {
  return {
    id: `tag-${i}`,
    name: `Tag ${i}`,
    slug: `tag-${i}`,
    color: 'amber',
    keywords: ['alpha', 'beta'],
    logCount: i,
    createdAt: '2026-11-02T08:00:00.000Z',
    updatedAt: '2026-11-02T08:00:00.000Z',
    ...overrides,
  };
}
