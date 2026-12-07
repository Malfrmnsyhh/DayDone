import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTag, res, stubApi } from '../test/api-stub.js';
import {
  listRoute,
  listUrls,
  logListItem,
  statsRoute,
} from '../test/dashboard-fixtures.js';
import { TestWrapper } from '../test/test-utils.js';
import { DashboardPage } from './dashboard-page.js';

const FIX = makeTag(1, { id: 'tag-fix', name: 'Fix Bug', color: 'amber' });
const MEET = makeTag(2, { id: 'tag-meet', name: 'Meeting', color: 'sky' });

function renderDashboard(path = '/') {
  return render(
    <TestWrapper initialEntries={[path]} routePath="/">
      <DashboardPage />
    </TestWrapper>,
  );
}

describe('DashboardPage: filter tag (?tagId=)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('?tagId di URL diteruskan ke request dan terpilih di pemilih tag', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([FIX, MEET]),
      'GET /logs/stats': statsRoute,
      'GET /logs': listRoute([logListItem('l1', 'Hasil filter')]),
    });
    renderDashboard('/?tagId=tag-fix&page=1');
    await screen.findByText('Hasil filter');

    expect(listUrls(fetchMock).some((u) => u.includes('tagId=tag-fix'))).toBe(true);
    await waitFor(() =>
      expect(screen.getByLabelText('Filter tag')).toHaveValue('tag-fix'),
    );
  });

  it('memilih tag mengisi tagId dan mereset halaman ke 1; "Semua tag" menghapusnya', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([FIX, MEET]),
      'GET /logs/stats': statsRoute,
      'GET /logs': listRoute([logListItem('l1', 'Catatan')]),
    });
    renderDashboard('/?page=3');
    await screen.findByText('Catatan');
    await screen.findByRole('option', { name: 'Fix Bug' });

    fireEvent.change(screen.getByLabelText('Filter tag'), {
      target: { value: 'tag-meet' },
    });
    await waitFor(() =>
      expect(
        listUrls(fetchMock).some(
          (u) => u.includes('tagId=tag-meet') && u.includes('page=1'),
        ),
      ).toBe(true),
    );

    fireEvent.change(screen.getByLabelText('Filter tag'), { target: { value: '' } });
    await waitFor(() => {
      expect(listUrls(fetchMock).at(-1)!).not.toContain('tagId');
    });
  });

  it('tombol Reset muncul saat tagId aktif dan menghapusnya dari request', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([FIX]),
      'GET /logs/stats': statsRoute,
      'GET /logs': listRoute([logListItem('l1', 'Catatan')]),
    });
    renderDashboard('/?tagId=tag-fix');
    await screen.findByText('Catatan');

    fireEvent.click(await screen.findByRole('button', { name: /Reset/ }));

    await waitFor(() => {
      const last = listUrls(fetchMock).at(-1)!;
      expect(last).not.toContain('tagId');
      expect(last).toContain('page=1');
    });
    expect(screen.getByLabelText('Filter tag')).toHaveValue('');
  });

  it('tagId asing tidak dipilih di pemilih dan tidak membuat crash', async () => {
    stubApi({
      'GET /tags': () => res([FIX]),
      'GET /logs/stats': statsRoute,
      'GET /logs': listRoute([]),
    });
    renderDashboard('/?tagId=tag-orang-lain');

    await screen.findByRole('option', { name: 'Fix Bug' });
    expect(screen.getByLabelText('Filter tag')).toHaveValue('');
    expect(await screen.findByText('Tidak Ada Logbook yang Cocok')).toBeInTheDocument();
  });
});
