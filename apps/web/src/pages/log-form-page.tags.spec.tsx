import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTag, res, stubApi } from '../test/api-stub.js';
import { tagSummary } from '../test/dashboard-fixtures.js';
import { TestWrapper } from '../test/test-utils.js';
import { LogFormPage } from './log-form-page.js';

const FIX = makeTag(1, { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Fix Bug', keywords: ['fix', 'bug'] });
const MEET = makeTag(2, { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', name: 'Meeting', keywords: ['rapat'] });
const DOCS = makeTag(3, { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', name: 'Docs', keywords: ['dokumentasi'] });

const detail = (description: string, tagIds: string[], extra: object = {}) => ({
  id: 'log-1',
  date: '2026-11-04',
  description,
  attachmentCount: 0,
  attachments: [],
  tags: tagIds.map((id) => tagSummary(id, id.replace('tag-', ''), 'amber')),
  createdAt: '2026-11-04T00:00:00.000Z',
  updatedAt: '2026-11-04T00:00:00.000Z',
  ...extra,
});

function renderNew(path = '/logs/new') {
  return render(
    <TestWrapper initialEntries={[path]} routePath="/logs/new">
      <LogFormPage />
    </TestWrapper>,
  );
}

const chip = (name: string) => screen.getByRole('button', { name: new RegExp(name) });
const typeDesc = (text: string) =>
  fireEvent.change(screen.getByLabelText(/Deskripsi Kegiatan Magang/i), {
    target: { value: text },
  });
const bodyOf = (fetchMock: ReturnType<typeof vi.fn>, method: string) => {
  const call = fetchMock.mock.calls.find(([, init]) => (init?.method ?? 'GET') === method);
  return call ? JSON.parse(call[1].body) : undefined;
};

describe('LogFormPage: tag (mode buat)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('auto-tag real-time dari deskripsi, dan submit mengirim tagIds eksplisit', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([FIX, MEET, DOCS]),
      'POST /logs': () => res(detail('x', []), 201),
    });
    renderNew();
    await screen.findByRole('button', { name: /Fix Bug/ });

    typeDesc('Rapat pagi lalu fix bug login');
    await waitFor(() => expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'true'));
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: /Simpan Logbook/ }));

    await waitFor(() => expect(bodyOf(fetchMock, 'POST')).toBeDefined());
    const body = bodyOf(fetchMock, 'POST');
    expect([...body.tagIds].sort()).toEqual(['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb']);
    expect(body).not.toHaveProperty('autoTag');
  });

  it('mengirim tagIds [] eksplisit bila user melepas semua tag (bukan auto-tag server)', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([FIX, MEET]),
      'POST /logs': () => res(detail('x', []), 201),
    });
    renderNew();
    await screen.findByRole('button', { name: /Fix Bug/ });

    typeDesc('Rapat pagi');
    await waitFor(() => expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'true'));
    fireEvent.click(chip('Meeting')); // dismiss
    fireEvent.click(screen.getByRole('button', { name: /Simpan Logbook/ }));

    await waitFor(() => expect(bodyOf(fetchMock, 'POST')).toBeDefined());
    expect(bodyOf(fetchMock, 'POST').tagIds).toEqual([]);
  });

  it('?tagId= valid dipilih sejak awal dan TIDAK membuat form langsung kotor', async () => {
    stubApi({ 'GET /tags': () => res([FIX, MEET]) });
    renderNew('/logs/new?tagId=bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');

    await waitFor(() => expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'true'));
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Proteksi Perubahan Aktif')).toBeInTheDocument();
    expect(screen.queryByText('Perubahan Belum Tersimpan')).not.toBeInTheDocument();
  });

  it('?tagId= bukan milik user (tidak ada di daftar) diabaikan', async () => {
    stubApi({ 'GET /tags': () => res([FIX, MEET]) });
    renderNew('/logs/new?tagId=dddddddd-dddd-4ddd-8ddd-dddddddddddd');

    await screen.findByRole('button', { name: /Fix Bug/ });
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'false');
    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('0/5 tag dipilih')).toBeInTheDocument();
  });

  it('mengganti tag secara manual membuat form kotor dan mengaktifkan beforeunload', async () => {
    stubApi({ 'GET /tags': () => res([FIX]) });
    renderNew();
    await screen.findByRole('button', { name: /Fix Bug/ });
    expect(screen.getByText('Proteksi Perubahan Aktif')).toBeInTheDocument();

    fireEvent.click(chip('Fix Bug'));

    await waitFor(() =>
      expect(screen.getByText('Perubahan Belum Tersimpan')).toBeInTheDocument(),
    );
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});
