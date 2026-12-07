import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTag, res, stubApi } from '../test/api-stub.js';
import { TestWrapper } from '../test/test-utils.js';
import { TagDetailPage } from './tag-detail-page.js';

const TAG = makeTag(1, { id: 'tag-fix', name: 'Fix Bug', logCount: 25 });

function item(id: string) {
  return {
    id,
    date: '2026-11-05',
    descriptionSnippet: `Catatan ${id}`,
    attachmentCount: 0,
    firstAttachmentThumbnailUrl: null,
    tags: [],
    createdAt: '2026-11-05T00:00:00.000Z',
    updatedAt: '2026-11-05T00:00:00.000Z',
  };
}

const logsPage = () =>
  res({
    data: [item('l1')],
    meta: { page: 1, limit: 10, total: 25, totalPages: 3 },
  });

function renderAt(path: string) {
  return render(
    <TestWrapper initialEntries={[path]} routePath="/tags/:id">
      <TagDetailPage />
    </TestWrapper>,
  );
}

const logsUrls = (fetchMock: ReturnType<typeof vi.fn>) =>
  fetchMock.mock.calls.map(([u]) => String(u)).filter((u) => u.includes('/logs?'));

describe('TagDetailPage (request & URL)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('useLogsList dipanggil dengan tagId dari rute, limit 10, halaman 1', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([TAG]),
      'GET /logs': logsPage,
    });
    renderAt('/tags/tag-fix');
    await screen.findByText('Catatan l1');

    const url = new URL(logsUrls(fetchMock)[0]);
    expect(url.searchParams.get('tagId')).toBe('tag-fix');
    expect(url.searchParams.get('limit')).toBe('10');
    expect(url.searchParams.get('page')).toBe('1');
  });

  it('search, tanggal, dan halaman dari URL ikut ke request (tersinkron useSearchParams)', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([TAG]),
      'GET /logs': logsPage,
    });
    renderAt('/tags/tag-fix?search=login&from=2026-11-01&to=2026-11-30&page=2');
    await screen.findByText('Catatan l1');

    const url = new URL(logsUrls(fetchMock)[0]);
    expect(url.searchParams.get('search')).toBe('login');
    expect(url.searchParams.get('from')).toBe('2026-11-01');
    expect(url.searchParams.get('to')).toBe('2026-11-30');
    expect(url.searchParams.get('page')).toBe('2');
    expect(url.searchParams.get('tagId')).toBe('tag-fix');
  });

  it('paginasi: tombol berikutnya meminta halaman 2 dengan tagId yang sama', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([TAG]),
      'GET /logs': logsPage,
    });
    renderAt('/tags/tag-fix');
    await screen.findByText('Catatan l1');

    fireEvent.click(screen.getByRole('button', { name: /Selanjutnya|Berikutnya|Next/i }));

    await waitFor(() => {
      expect(
        logsUrls(fetchMock).some((u) => u.includes('page=2') && u.includes('tagId=tag-fix')),
      ).toBe(true);
    });
    expect(window.scrollTo).toHaveBeenCalled();
  });
});
