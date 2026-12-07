import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTag, res, stubApi } from '../test/api-stub.js';
import {
  listRoute,
  logListItem,
  statsRoute,
  tagSummary,
} from '../test/dashboard-fixtures.js';
import { TestWrapper } from '../test/test-utils.js';
import { DashboardPage } from './dashboard-page.js';

const FIX = makeTag(1, { id: 'tag-fix', name: 'Fix Bug', color: 'amber' });

function renderDashboard() {
  return render(
    <TestWrapper initialEntries={['/']} routePath="/">
      <DashboardPage />
    </TestWrapper>,
  );
}

describe('DashboardPage: tag pada daftar logbook', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('LogCard menampilkan badge tag (maks. 3 + "+N") tanpa tautan bersarang', async () => {
    stubApi({
      'GET /tags': () => res([FIX]),
      'GET /logs/stats': statsRoute,
      'GET /logs': listRoute([
        logListItem('l1', 'Catatan bertag', [
          tagSummary('a', 'Fix Bug', 'amber'),
          tagSummary('b', 'Meeting', 'sky'),
          tagSummary('c', 'Docs', 'emerald'),
          tagSummary('d', 'Review', 'lilac'),
          tagSummary('e', 'Feature', 'periwinkle'),
        ]),
      ]),
    });
    const { container } = renderDashboard();

    const tagList = await screen.findByRole('list', { name: 'Tag logbook' });
    expect(within(tagList).getAllByTestId('tag-badge')).toHaveLength(3);
    expect(within(tagList).getByText('+2')).toBeInTheDocument();
    expect(within(tagList).getByText('Fix Bug')).toBeInTheDocument();

    const card = screen.getByRole('link', { name: /Buka logbook tanggal/ });
    expect(card.querySelectorAll('a')).toHaveLength(0);
    expect(container.querySelectorAll('a a')).toHaveLength(0);
    expect(container.querySelectorAll('a button')).toHaveLength(0);
  });

  it('log tanpa kolom tags (data lama) tetap dirender tanpa daftar tag', async () => {
    stubApi({
      'GET /tags': () => res([FIX]),
      'GET /logs/stats': statsRoute,
      'GET /logs': () =>
        res({
          data: [{ ...logListItem('l1', 'Catatan lama'), tags: undefined }],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        }),
    });
    renderDashboard();

    expect(await screen.findByText('Catatan lama')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Tag logbook' })).not.toBeInTheDocument();
  });
});
