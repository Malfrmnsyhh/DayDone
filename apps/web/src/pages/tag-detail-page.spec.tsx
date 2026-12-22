import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTag, res, stubApi } from '../test/api-stub.js';
import { TestWrapper } from '../test/test-utils.js';
import { TagDetailPage } from './tag-detail-page.js';

const TAG = makeTag(1, {
  id: 'tag-fix',
  name: 'Fix Bug',
  color: 'amber',
  keywords: ['fix', 'bug', 'perbaiki'],
  logCount: 4,
});

function logItem(id: string, snippet: string) {
  return {
    id,
    date: '2026-11-05',
    descriptionSnippet: snippet,
    attachmentCount: 0,
    firstAttachmentThumbnailUrl: null,
    tags: [{ id: 'tag-fix', name: 'Fix Bug', slug: 'fix-bug', color: 'amber' }],
    createdAt: '2026-11-05T00:00:00.000Z',
    updatedAt: '2026-11-05T00:00:00.000Z',
  };
}

function page(items: unknown[], total = items.length, totalPages = 1) {
  return res({ data: items, meta: { page: 1, limit: 10, total, totalPages } });
}

function renderAt(path: string) {
  return render(
    <TestWrapper initialEntries={[path]} routePath="/tags/:id">
      <TagDetailPage />
    </TestWrapper>,
  );
}

describe('TagDetailPage (tampilan)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('header berwarna tag: nama, jumlah catatan, kata kunci, dan tautan Tulis Logbook ber-tagId', async () => {
    stubApi({
      'GET /tags': () => res([TAG]),
      'GET /logs': () => page([logItem('l1', 'Memperbaiki login')], 4),
    });
    renderAt('/tags/tag-fix');

    const heading = await screen.findByRole('heading', { level: 1, name: 'Fix Bug' });
    expect(heading.closest('header')).toHaveClass('bg-bento-amber');
    expect(screen.getByText('4 catatan')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Kata kunci tag' })).toHaveTextContent('perbaiki');
    expect(screen.getByRole('link', { name: /Tulis Logbook/ })).toHaveAttribute(
      'href',
      '/logs/new?tagId=tag-fix',
    );
    expect(await screen.findByText('Memperbaiki login')).toBeInTheDocument();
  });

  it('tidak menampilkan filter tag (ditentukan rute) tetapi pencarian tetap ada', async () => {
    stubApi({
      'GET /tags': () => res([TAG]),
      'GET /logs': () => page([logItem('l1', 'Catatan')]),
    });
    renderAt('/tags/tag-fix');
    await screen.findByText('Catatan');

    expect(screen.queryByLabelText('Filter tag')).not.toBeInTheDocument();
    expect(screen.getByRole('search')).toBeInTheDocument();
  });

  it('daftar kosong menampilkan EmptyState', async () => {
    stubApi({
      'GET /tags': () => res([TAG]),
      'GET /logs': () => page([], 0, 0),
    });
    renderAt('/tags/tag-fix');

    expect(await screen.findByText('Belum Ada Logbook')).toBeInTheDocument();
  });

  it('tag tidak ditemukan: NotFoundState dengan tautan kembali ke /tags dan tidak memanggil GET /logs', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([TAG]),
      'GET /logs': () => page([], 0, 0),
    });
    renderAt('/tags/tidak-ada');

    expect(await screen.findByText('Tag Tidak Ditemukan')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Kembali ke Tag & Kategori/ })).toHaveAttribute(
      'href',
      '/tags',
    );
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    const calledLogs = fetchMock.mock.calls.some(([url]) =>
      String(url).includes('/logs'),
    );
    expect(calledLogs).toBe(false);
  });

  it('error memuat logbook: ErrorState dengan Coba Lagi', async () => {
    stubApi({
      'GET /tags': () => res([TAG]),
      'GET /logs': () => res({ message: 'x' }, 500),
    });
    renderAt('/tags/tag-fix');

    expect(await screen.findByText('Gagal Memuat Logbook')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Coba Lagi/ })).toBeInTheDocument();
  });

  it('tanpa elemen interaktif bersarang pada daftar kartu logbook', async () => {
    stubApi({
      'GET /tags': () => res([TAG]),
      'GET /logs': () => page([logItem('l1', 'A'), logItem('l2', 'B')], 2),
    });
    const { container } = renderAt('/tags/tag-fix');
    await screen.findByText('A');

    expect(container.querySelectorAll('a a')).toHaveLength(0);
    expect(container.querySelectorAll('a button')).toHaveLength(0);
  });
});
