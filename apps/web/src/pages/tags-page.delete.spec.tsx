import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calledMethods, makeTag, res, stubApi } from '../test/api-stub.js';
import { TestWrapper } from '../test/test-utils.js';
import { TagsPage } from './tags-page.js';

function renderPage() {
  return render(
    <TestWrapper initialEntries={['/tags']} routePath="/tags">
      <TagsPage />
    </TestWrapper>,
  );
}

describe('TagsPage (hapus tag)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('konfirmasi menegaskan logbook tidak terhapus, lalu DELETE dan daftar dimuat ulang', async () => {
    let deleted = false;
    const fetchMock = stubApi({
      'GET /tags': () => res(deleted ? [] : [makeTag(1, { name: 'Fix Bug' })]),
      'DELETE /tags/tag-1': () => {
        deleted = true;
        return res(undefined, 204);
      },
    });
    renderPage();
    await screen.findByRole('link', { name: 'Fix Bug' });

    fireEvent.click(screen.getByRole('button', { name: 'Hapus tag Fix Bug' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Menghapus tag tidak menghapus logbook');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Ya, Hapus Tag' }));

    await waitFor(() => expect(screen.getByText('Belum Ada Tag')).toBeInTheDocument());
    expect(calledMethods(fetchMock)).toContain('DELETE');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('Batal pada konfirmasi tidak mengirim DELETE', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([makeTag(1, { name: 'Fix Bug' })]),
    });
    renderPage();
    await screen.findByRole('link', { name: 'Fix Bug' });

    fireEvent.click(screen.getByRole('button', { name: 'Hapus tag Fix Bug' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Batal' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(calledMethods(fetchMock)).not.toContain('DELETE');
  });

  it('gagal menghapus: pesan role=alert berbahasa Indonesia dan modal tertutup', async () => {
    stubApi({
      'GET /tags': () => res([makeTag(1, { name: 'Fix Bug' })]),
      'DELETE /tags/tag-1': () =>
        res({ statusCode: 404, code: 'TAG_NOT_FOUND', message: 'x' }, 404),
    });
    renderPage();
    await screen.findByRole('link', { name: 'Fix Bug' });

    fireEvent.click(screen.getByRole('button', { name: 'Hapus tag Fix Bug' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Ya, Hapus Tag' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Tag tidak ditemukan');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
