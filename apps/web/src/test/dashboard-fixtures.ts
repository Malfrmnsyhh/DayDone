import { vi } from 'vitest';
import { res } from './api-stub.js';

/** Ringkasan tag pada objek log (bentuk respons API). */
export function tagSummary(id: string, name: string, color: string) {
  return {
    id,
    name,
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    color,
  };
}

export function logListItem(id: string, snippet: string, tags: unknown[] = []) {
  return {
    id,
    date: '2026-11-05',
    descriptionSnippet: snippet,
    attachmentCount: 0,
    firstAttachmentThumbnailUrl: null,
    tags,
    createdAt: '2026-11-05T00:00:00.000Z',
    updatedAt: '2026-11-05T00:00:00.000Z',
  };
}

export const statsRoute = () =>
  res({ month: '2026-11', totalThisMonth: 0, totalAllTime: 0, loggedDates: [] });

export function listRoute(items: unknown[]) {
  return () =>
    res({
      data: items,
      meta: { page: 1, limit: 10, total: items.length, totalPages: 1 },
    });
}

/** URL permintaan daftar logbook (bukan stats/by-date/detail). */
export function listUrls(fetchMock: ReturnType<typeof vi.fn>): string[] {
  return fetchMock.mock.calls
    .map(([u]) => String(u))
    .filter((u) => /\/logs\?/.test(u) && !u.includes('/logs/stats'));
}
