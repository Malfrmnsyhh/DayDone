import { useQueryClient } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTag, res, stubApi } from '../test/api-stub.js';
import { tagSummary } from '../test/dashboard-fixtures.js';
import { TestWrapper } from '../test/test-utils.js';
import { LogFormPage } from './log-form-page.js';

const FIX = makeTag(1, { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Fix Bug', keywords: ['fix', 'bug'] });
const MEET = makeTag(2, { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', name: 'Meeting', keywords: ['rapat'] });
const DOCS = makeTag(3, { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', name: 'Docs', keywords: ['dokumentasi'] });

const detail = (description: string, tagIds: string[]) => ({
  id: 'log-1',
  date: '2026-11-04',
  description,
  attachmentCount: 0,
  attachments: [],
  tags: tagIds.map((id) => tagSummary(id, id.replace('tag-', ''), 'amber')),
  createdAt: '2026-11-04T00:00:00.000Z',
  updatedAt: '2026-11-04T00:00:00.000Z',
});

/** Mengekspos QueryClient agar test bisa memicu refetch detail seperti pasca unggah foto. */
let capturedClient: ReturnType<typeof useQueryClient> | null = null;
function ClientProbe() {
  capturedClient = useQueryClient();
  return null;
}

function renderEdit() {
  return render(
    <TestWrapper initialEntries={['/logs/log-1/edit']} routePath="/logs/:id/edit">
      <ClientProbe />
      <LogFormPage />
    </TestWrapper>,
  );
}

const chip = (name: string) => screen.getByRole('button', { name: new RegExp(name) });

describe('LogFormPage: tag (mode ubah)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    capturedClient = null;
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('memuat tag awal dari existingLog.tags tanpa menimpanya dengan auto-tag', async () => {
    stubApi({
      'GET /tags': () => res([FIX, MEET, DOCS]),
      // deskripsi cocok dengan Fix Bug + Meeting, tetapi tag tersimpan hanya Docs
      'GET /logs/log-1': () => res(detail('Rapat standup dan fix bug', ['cccccccc-cccc-4ccc-8ccc-cccccccccccc'])),
    });
    renderEdit();

    await screen.findByRole('button', { name: /Docs/ });
    await waitFor(() => expect(chip('Docs')).toHaveAttribute('aria-pressed', 'true'));
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'false');
    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Proteksi Perubahan Aktif')).toBeInTheDocument();
  });

  it('"Deteksi Otomatis" menerapkan matchAutoTags secara sadar dan membuat form kotor', async () => {
    stubApi({
      'GET /tags': () => res([FIX, MEET, DOCS]),
      'GET /logs/log-1': () => res(detail('Rapat standup dan fix bug', ['cccccccc-cccc-4ccc-8ccc-cccccccccccc'])),
    });
    renderEdit();
    await waitFor(() => expect(chip('Docs')).toHaveAttribute('aria-pressed', 'true'));

    fireEvent.click(screen.getByRole('button', { name: /Deteksi Otomatis/ }));

    await waitFor(() => expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'true'));
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'true');
    expect(chip('Docs')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Perubahan Belum Tersimpan')).toBeInTheDocument();
  });

  it('submit PATCH mengirim tagIds sesuai tampilan form (termasuk perubahan manual)', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([FIX, MEET, DOCS]),
      'GET /logs/log-1': () => res(detail('Catatan', ['cccccccc-cccc-4ccc-8ccc-cccccccccccc'])),
      'PATCH /logs/log-1': () => res(detail('Catatan', ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'])),
    });
    renderEdit();
    await waitFor(() => expect(chip('Docs')).toHaveAttribute('aria-pressed', 'true'));

    fireEvent.click(chip('Docs')); // lepas
    fireEvent.click(chip('Fix Bug')); // pilih
    fireEvent.click(screen.getByRole('button', { name: /Simpan Perubahan/ }));

    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([, i]) => i?.method === 'PATCH')).toBe(true),
    );
    const call = fetchMock.mock.calls.find(([, i]) => i?.method === 'PATCH')!;
    const body = JSON.parse(call[1].body);
    expect(body.tagIds).toEqual(['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa']);
    expect(body).not.toHaveProperty('autoTag');
  });

  it('initializedLogIdRef: refetch detail (pasca unggah/hapus foto) tidak menimpa perubahan tag belum disimpan', async () => {
    let version = 0;
    stubApi({
      'GET /tags': () => res([FIX, MEET, DOCS]),
      'GET /logs/log-1': () =>
        res(detail(`Catatan v${++version}`, version === 1 ? ['cccccccc-cccc-4ccc-8ccc-cccccccccccc'] : ['cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'])),
    });
    renderEdit();
    await waitFor(() => expect(chip('Docs')).toHaveAttribute('aria-pressed', 'true'));

    fireEvent.click(chip('Fix Bug')); // perubahan tag belum disimpan
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'true');

    await act(async () => {
      await capturedClient!.invalidateQueries({ queryKey: ['logs', 'detail', 'log-1'] });
    });

    expect(version).toBeGreaterThanOrEqual(2); // detail benar-benar di-refetch
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'true');
    expect(chip('Docs')).toHaveAttribute('aria-pressed', 'true');
    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'false'); // tag server baru tidak menimpa
  });
});
