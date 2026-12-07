import { fireEvent, render, screen, within } from '@testing-library/react';
// Helper fetch-stub bersama: lihat src/test/api-stub.ts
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

describe('TagsPage (tampilan)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('skeleton lalu grid kartu tag dengan logCount, kata kunci, dan kuota', async () => {
    stubApi({
      'GET /tags': () =>
        res([
          makeTag(1, { logCount: 12, keywords: ['a', 'b', 'c', 'd', 'e', 'f'] }),
          makeTag(2, { name: 'Meeting', color: 'sky', logCount: 0, keywords: [] }),
        ]),
    });
    renderPage();

    expect(screen.getByTestId('tags-skeleton')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Tag 1' })).toHaveAttribute(
      'href',
      '/tags/tag-1',
    );
    expect(screen.getByText('12 catatan')).toBeInTheDocument();
    expect(screen.getByText('+2')).toBeInTheDocument(); // 6 kata kunci, 4 tampil
    expect(screen.getByText(/Belum ada kata kunci/)).toBeInTheDocument();
    expect(screen.getByText('2 / 30')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Buat Tag/ })).toBeEnabled();
  });

  it('empty state saat belum ada tag', async () => {
    stubApi({ 'GET /tags': () => res([]) });
    renderPage();

    expect(await screen.findByText('Belum Ada Tag')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Daftar tag' })).not.toBeInTheDocument();
  });

  it('error state dengan tombol Coba Lagi yang memuat ulang', async () => {
    let attempts = 0;
    stubApi({
      'GET /tags': () => (++attempts === 1 ? res({ message: 'x' }, 500) : res([makeTag(1)])),
    });
    renderPage();

    expect(await screen.findByText('Gagal Memuat Tag')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Coba Lagi/ }));
    expect(await screen.findByRole('link', { name: 'Tag 1' })).toBeInTheDocument();
  });

  it('kuota penuh (30/30): tombol Buat Tag nonaktif dengan keterangan', async () => {
    stubApi({
      'GET /tags': () => res(Array.from({ length: 30 }, (_, i) => makeTag(i + 1))),
    });
    renderPage();

    await screen.findByRole('link', { name: 'Tag 30' });
    expect(screen.getByText('30 / 30')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Buat Tag/ })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Kuota 30 tag penuh');
  });

  it('Buat Tag membuka modal kosong; Ubah membuka modal terisi', async () => {
    stubApi({ 'GET /tags': () => res([makeTag(1, { name: 'Fix Bug' })]) });
    renderPage();
    await screen.findByRole('link', { name: 'Fix Bug' });

    fireEvent.click(screen.getByRole('button', { name: /Buat Tag/ }));
    expect(screen.getByRole('dialog', { name: 'Buat Tag Baru' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Batal' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ubah tag Fix Bug' }));
    const dialog = screen.getByRole('dialog', { name: 'Ubah Tag' });
    expect(within(dialog).getByRole('textbox', { name: /^Nama Tag$/ })).toHaveValue('Fix Bug');
  });

  it('tanpa elemen interaktif bersarang (<a> dalam <a>, <button> dalam <a>)', async () => {
    stubApi({ 'GET /tags': () => res([makeTag(1), makeTag(2), makeTag(3)]) });
    const { container } = renderPage();
    await screen.findByRole('link', { name: 'Tag 1' });

    expect(container.querySelectorAll('a a')).toHaveLength(0);
    expect(container.querySelectorAll('a button')).toHaveLength(0);
    expect(container.querySelectorAll('button a')).toHaveLength(0);
    expect(screen.getAllByRole('link')).toHaveLength(3); // satu tautan (judul) per kartu
    expect(screen.getAllByRole('button', { name: /^Ubah tag/ })).toHaveLength(3);
  });

  it('hanya memanggil GET /tags saat dimuat (tanpa mutasi)', async () => {
    const fetchMock = stubApi({ 'GET /tags': () => res([makeTag(1)]) });
    renderPage();
    await screen.findByRole('link', { name: 'Tag 1' });

    expect(calledMethods(fetchMock)).toEqual(['GET']);
  });
});
