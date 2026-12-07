import type { TagItem } from '@daydone/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TestWrapper } from '../../test/test-utils.js';
import { TagFormModal } from './tag-form-modal.js';
import { normalizeKeywordPreview, splitKeywordInput } from './tag-form-utils.js';

const EXISTING: TagItem = {
  id: 'tag-1',
  name: 'Fix Bug',
  slug: 'fix-bug',
  color: 'amber',
  keywords: ['fix', 'bug'],
  logCount: 3,
  createdAt: '2026-11-02T08:00:00.000Z',
  updatedAt: '2026-11-02T08:00:00.000Z',
};

function jsonResponse(body: unknown, status = 200) {
  return { ok: status < 400, status, json: async () => body };
}

function renderModal(props: { tag?: TagItem | null; onClose?: () => void } = {}) {
  const onClose = props.onClose ?? vi.fn();
  render(
    <TestWrapper>
      <TagFormModal isOpen tag={props.tag} onClose={onClose} />
    </TestWrapper>,
  );
  return { onClose };
}

const nameInput = () => screen.getByRole('textbox', { name: /^Nama Tag$/i });
const keywordsInput = () => screen.getByRole('textbox', { name: /^Kata Kunci$/i });
const submitButton = (name: RegExp) => screen.getByRole('button', { name });

describe('tag-form-utils', () => {
  it('splitKeywordInput memecah koma dan membuang elemen kosong', () => {
    expect(splitKeywordInput(' fix, ,bug ,, perbaiki ')).toEqual(['fix', 'bug', 'perbaiki']);
    expect(splitKeywordInput('')).toEqual([]);
  });

  it('normalizeKeywordPreview: huruf kecil, spasi dirapatkan, tanpa duplikat', () => {
    expect(normalizeKeywordPreview(['Fix', 'FIX', 'Code  Review'])).toEqual([
      'fix',
      'code review',
    ]);
  });
});

describe('TagFormModal', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('mode buat: dialog beraksesibilitas, fokus awal di nama, warna default periwinkle', () => {
    renderModal();

    expect(screen.getByRole('dialog', { name: 'Buat Tag Baru' })).toBeInTheDocument();
    expect(nameInput()).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Periwinkle' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getAllByRole('radio')).toHaveLength(5);
  });

  it('validasi: nama kosong, nama tanpa huruf/angka, dan nama > 30 karakter', async () => {
    renderModal();

    fireEvent.click(submitButton(/Buat Tag/));
    expect(await screen.findByText('Nama tag wajib diisi')).toBeInTheDocument();
    expect(nameInput()).toHaveAttribute('aria-invalid', 'true');

    fireEvent.change(nameInput(), { target: { value: '!!!' } });
    fireEvent.click(submitButton(/Buat Tag/));
    expect(
      await screen.findByText('Nama tag harus memuat minimal satu huruf atau angka'),
    ).toBeInTheDocument();

    fireEvent.change(nameInput(), { target: { value: 'a'.repeat(31) } });
    fireEvent.click(submitButton(/Buat Tag/));
    expect(await screen.findByText('Nama tag maksimal 30 karakter')).toBeInTheDocument();
  });

  it('validasi: lebih dari 15 kata kunci ditolak', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderModal();

    fireEvent.change(nameInput(), { target: { value: 'Banyak' } });
    fireEvent.change(keywordsInput(), {
      target: { value: Array.from({ length: 16 }, (_, i) => `k${i}`).join(', ') },
    });
    fireEvent.click(submitButton(/Buat Tag/));

    expect(await screen.findByText('Kata kunci maksimal 15 per tag')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('pratinjau kata kunci dinormalkan dan penghitung terbarui', () => {
    renderModal();

    fireEvent.change(keywordsInput(), { target: { value: 'Fix, FIX, Code  Review' } });

    const preview = screen.getByRole('list', { name: 'Pratinjau kata kunci' });
    expect(preview).toHaveTextContent('fix');
    expect(preview).toHaveTextContent('code review');
    expect(preview.querySelectorAll('li')).toHaveLength(2);
    expect(screen.getByText('3 / 15')).toBeInTheDocument();
  });

  it('mode buat: mengirim POST dengan payload ternormalisasi lalu menutup modal', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ ...EXISTING, id: 'baru' }, 201));
    vi.stubGlobal('fetch', fetchMock);
    const { onClose } = renderModal();

    fireEvent.change(nameInput(), { target: { value: '  Meeting ' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Sky' }));
    fireEvent.change(keywordsInput(), { target: { value: 'Rapat, standup, rapat' } });
    fireEvent.click(submitButton(/Buat Tag/));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/tags$/);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      name: 'Meeting',
      color: 'sky',
      keywords: ['rapat', 'standup'],
    });
  });

  it('mode ubah: terisi dari tag, kirim PATCH ke /tags/:id', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(EXISTING));
    vi.stubGlobal('fetch', fetchMock);
    const { onClose } = renderModal({ tag: EXISTING });

    expect(screen.getByRole('dialog', { name: 'Ubah Tag' })).toBeInTheDocument();
    expect(nameInput()).toHaveValue('Fix Bug');
    expect(keywordsInput()).toHaveValue('fix, bug');
    expect(screen.getByRole('radio', { name: 'Amber' })).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(screen.getByRole('radio', { name: 'Lilac' }));
    fireEvent.click(submitButton(/Simpan Perubahan/));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/tags\/tag-1$/);
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body).color).toBe('lilac');
  });

  it('409 TAG_NAME_CONFLICT: error inline role=alert di field nama, modal tetap terbuka', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(
          { statusCode: 409, error: 'Conflict', message: 'dup', code: 'TAG_NAME_CONFLICT' },
          409,
        ),
      ),
    );
    const { onClose } = renderModal();

    fireEvent.change(nameInput(), { target: { value: 'Fix Bug' } });
    fireEvent.click(submitButton(/Buat Tag/));

    const alert = await screen.findByText(/Tag dengan nama tersebut sudah ada/);
    expect(alert.closest('[role="alert"]')).not.toBeNull();
    expect(nameInput()).toHaveAttribute('aria-invalid', 'true');
    expect(onClose).not.toHaveBeenCalled();
    await waitFor(() => expect(submitButton(/Buat Tag/)).toBeEnabled());
  });

  it('409 TAG_LIMIT_REACHED: pesan umum role=alert di atas form', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(
          { statusCode: 409, error: 'Conflict', message: 'penuh', code: 'TAG_LIMIT_REACHED' },
          409,
        ),
      ),
    );
    renderModal();

    fireEvent.change(nameInput(), { target: { value: 'Baru' } });
    fireEvent.click(submitButton(/Buat Tag/));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Batas maksimal 30 tag telah tercapai');
    expect(nameInput()).toHaveAttribute('aria-invalid', 'false');
  });

  it('error jaringan menampilkan pesan umum Bahasa Indonesia', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    renderModal();

    fireEvent.change(nameInput(), { target: { value: 'Baru' } });
    fireEvent.click(submitButton(/Buat Tag/));

    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal menyimpan tag');
  });

  it('anti double-submit: klik ganda hanya mengirim satu request dan tombol menampilkan status', async () => {
    let resolveFetch: ((value: unknown) => void) | undefined;
    const fetchMock = vi.fn().mockImplementation(
      () => new Promise((resolve) => (resolveFetch = resolve)),
    );
    vi.stubGlobal('fetch', fetchMock);
    const { onClose } = renderModal();

    fireEvent.change(nameInput(), { target: { value: 'Docs' } });
    const form = screen.getByRole('dialog').querySelector('form') as HTMLFormElement;
    fireEvent.submit(form);
    fireEvent.submit(form);

    await waitFor(() => expect(screen.getByText('Menyimpan...')).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(submitButton(/Menyimpan/)).toBeDisabled();

    resolveFetch?.(jsonResponse(EXISTING, 201));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it('Escape menutup modal, tetapi tidak saat sedang menyimpan', async () => {
    let resolveFetch: ((value: unknown) => void) | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => new Promise((resolve) => (resolveFetch = resolve))),
    );
    const { onClose } = renderModal();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.change(nameInput(), { target: { value: 'Docs' } });
    fireEvent.click(submitButton(/Buat Tag/));
    await waitFor(() => expect(screen.getByText('Menyimpan...')).toBeInTheDocument());

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    resolveFetch?.(jsonResponse(EXISTING, 201));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(2));
  });

  it('focus trap: Tab dari elemen terakhir ke pertama dan Shift+Tab sebaliknya', () => {
    renderModal();

    const dialog = screen.getByRole('dialog');
    const focusables = Array.from(
      dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])'),
    );
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    last.focus();
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(first).toHaveFocus();

    first.focus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();
  });

  it('tombol Batal menutup modal tanpa request', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { onClose } = renderModal();

    fireEvent.click(screen.getByRole('button', { name: 'Batal' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});