import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { res, stubApi } from '../test/api-stub.js';
import { tagSummary } from '../test/dashboard-fixtures.js';
import { TestWrapper } from '../test/test-utils.js';
import { LogDetailPage } from './log-detail-page.js';

function detail(tags: unknown) {
  return {
    id: 'log-1',
    date: '2026-11-05',
    description: 'Fix bug login dan rapat standup',
    attachmentCount: 0,
    attachments: [],
    ...(tags === undefined ? {} : { tags }),
    createdAt: '2026-11-05T00:00:00.000Z',
    updatedAt: '2026-11-05T00:00:00.000Z',
  };
}

function renderDetail() {
  return render(
    <TestWrapper initialEntries={['/logs/log-1']} routePath="/logs/:id">
      <LogDetailPage />
    </TestWrapper>,
  );
}

describe('LogDetailPage: tag logbook', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('menampilkan tag sebagai tautan ke /tags/:id', async () => {
    stubApi({
      'GET /logs/log-1': () =>
        res(
          detail([
            tagSummary('tag-fix', 'Fix Bug', 'amber'),
            tagSummary('tag-meet', 'Meeting', 'sky'),
          ]),
        ),
    });
    renderDetail();

    const list = await screen.findByRole('list', { name: 'Tag logbook' });
    const fix = within(list).getByRole('link', { name: 'Buka koleksi tag Fix Bug' });
    const meet = within(list).getByRole('link', { name: 'Buka koleksi tag Meeting' });
    expect(fix).toHaveAttribute('href', '/tags/tag-fix');
    expect(meet).toHaveAttribute('href', '/tags/tag-meet');
    expect(fix).toHaveClass('bg-bento-amber');
    expect(meet).toHaveClass('bg-bento-sky');
  });

  it('tanpa tag: daftar tag tidak dirender', async () => {
    stubApi({ 'GET /logs/log-1': () => res(detail([])) });
    renderDetail();

    expect(await screen.findByText(/Fix bug login dan rapat standup/)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Tag logbook' })).not.toBeInTheDocument();
  });

  it('respons lama tanpa kolom tags tidak membuat halaman crash', async () => {
    stubApi({ 'GET /logs/log-1': () => res(detail(undefined)) });
    renderDetail();

    expect(await screen.findByText(/Fix bug login dan rapat standup/)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Tag logbook' })).not.toBeInTheDocument();
  });

  it('tautan tag tidak bersarang di dalam tautan lain', async () => {
    stubApi({
      'GET /logs/log-1': () => res(detail([tagSummary('tag-fix', 'Fix Bug', 'amber')])),
    });
    const { container } = renderDetail();
    await screen.findByRole('link', { name: 'Buka koleksi tag Fix Bug' });

    expect(container.querySelectorAll('a a')).toHaveLength(0);
    expect(container.querySelectorAll('a button')).toHaveLength(0);
  });
});
