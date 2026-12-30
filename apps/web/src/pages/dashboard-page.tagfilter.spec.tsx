import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTag, res, stubApi } from '../test/api-stub.js';
import {
  listRoute,
  listUrls,
  logListItem,
} from '../test/dashboard-fixtures.js';
import { TestWrapper } from '../test/test-utils.js';
import { LogsPage } from './logs-page.js';

const FIX_ID = '11111111-1111-4111-8111-111111111111';
const MEET_ID = '22222222-2222-4222-8222-222222222222';
const FOREIGN_ID = '99999999-9999-4999-8999-999999999999';

const FIX = makeTag(1, { id: FIX_ID, name: 'Fix Bug', color: 'amber' });
const MEET = makeTag(2, { id: MEET_ID, name: 'Meeting', color: 'sky' });

function renderLogs(path = '/logs') {
  return render(
    <TestWrapper initialEntries={[path]} routePath="/logs">
      <LogsPage />
    </TestWrapper>,
  );
}

describe('LogsPage: filter tag (?tagId=)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('?tagId di URL diteruskan ke request, terpilih di pemilih tag, dan tampil sebagai chip aktif', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([FIX, MEET]),
      'GET /logs': listRoute([logListItem('l1', 'Hasil filter')]),
    });
    renderLogs(`/logs?tagId=${FIX_ID}&page=1`);
    await screen.findByText('Hasil filter');

    expect(listUrls(fetchMock).some((u) => u.includes(`tagId=${FIX_ID}`))).toBe(
      true,
    );
    await waitFor(() =>
      expect(screen.getByLabelText('Filter tag')).toHaveValue(FIX_ID),
    );
    expect(
      screen.getByRole('button', { name: 'Hapus filter tag Fix Bug' }),
    ).toBeInTheDocument();
  });

  it('memilih tag mengisi tagId dan mereset halaman ke 1; "Semua tag" menghapusnya', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([FIX, MEET]),
      'GET /logs': listRoute([logListItem('l1', 'Catatan')]),
    });
    renderLogs('/logs?page=3');
    await screen.findByText('Catatan');
    await screen.findByRole('option', { name: 'Fix Bug' });

    fireEvent.change(screen.getByLabelText('Filter tag'), {
      target: { value: MEET_ID },
    });
    await waitFor(() =>
      expect(
        listUrls(fetchMock).some(
          (u) => u.includes(`tagId=${MEET_ID}`) && u.includes('page=1'),
        ),
      ).toBe(true),
    );

    fireEvent.change(screen.getByLabelText('Filter tag'), {
      target: { value: '' },
    });
    await waitFor(() => {
      expect(listUrls(fetchMock).at(-1)!).not.toContain('tagId');
    });
  });

  it('tombol "Hapus semua filter" muncul saat tagId aktif dan menghapusnya dari request', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([FIX]),
      'GET /logs': listRoute([logListItem('l1', 'Catatan')]),
    });
    renderLogs(`/logs?tagId=${FIX_ID}`);
    await screen.findByText('Catatan');

    fireEvent.click(
      await screen.findByRole('button', { name: /Hapus semua filter/i }),
    );

    await waitFor(() => {
      const last = listUrls(fetchMock).at(-1)!;
      expect(last).not.toContain('tagId');
      expect(last).toContain('page=1');
    });
    expect(screen.getByLabelText('Filter tag')).toHaveValue('');
  });

  it('tagId asing (UUID valid milik lain) tidak dipilih di pemilih dan tidak membuat crash', async () => {
    stubApi({
      'GET /tags': () => res([FIX]),
      'GET /logs': listRoute([]),
    });
    renderLogs(`/logs?tagId=${FOREIGN_ID}`);

    await screen.findByRole('option', { name: 'Fix Bug' });
    expect(screen.getByLabelText('Filter tag')).toHaveValue('');
    expect(
      await screen.findByText('Tidak Ada Logbook yang Cocok'),
    ).toBeInTheDocument();
  });
});
