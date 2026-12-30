import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeTag, res, stubApi } from '../test/api-stub.js';
import { listUrls, logListItem } from '../test/dashboard-fixtures.js';
import { TestWrapper } from '../test/test-utils.js';
import { LogsPage } from './logs-page.js';

const FIX_ID = '11111111-1111-4111-8111-111111111111';
const FIX = makeTag(1, { id: FIX_ID, name: 'Fix Bug', color: 'amber' });

function renderLogs(path = '/logs') {
  return render(
    <TestWrapper initialEntries={[path]} routePath="/logs">
      <LogsPage />
    </TestWrapper>,
  );
}

function makePaginatedLogs(
  page: number,
  limit: number,
  total: number,
  count = Math.min(limit, total),
) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const data = Array.from({ length: count }, (_, i) =>
    logListItem(`l-${page}-${i}`, `Catatan halaman ${page} nomor ${i + 1}`),
  );
  return {
    data,
    meta: { page, limit, total, totalPages },
  };
}

describe('LogsPage (/logs)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
    vi.useFakeTimers({ toFake: ['Date'] });
    // Rabu, 11 November 2026 (Senin minggu ini = 2026-11-09, awal bulan = 2026-11-01)
    vi.setSystemTime(new Date(2026, 10, 11, 10, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('menampilkan konteks hasil, pemilih jumlah per halaman 10/25/50, dan pagination bernomor dengan ellipsis', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([FIX]),
      'GET /logs': (url: string) => {
        const u = new URL(url, 'http://localhost');
        const p = Number(u.searchParams.get('page') || '1');
        const l = Number(u.searchParams.get('limit') || '10');
        return res(makePaginatedLogs(p, l, 82));
      },
    });

    renderLogs('/logs?page=5&limit=10');

    expect(
      await screen.findByText('Menampilkan 41–50 dari 82 catatan'),
    ).toBeInTheDocument();
    expect(screen.getByText('82 Catatan')).toBeInTheDocument();

    // Pagination bernomor: halaman 5 dari 9 menampilkan 1, …, 4, 5, 6, …, 9
    const currentPageBtn = screen.getByRole('button', { name: 'Halaman 5' });
    expect(currentPageBtn).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Halaman 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Halaman 9' })).toBeInTheDocument();
    expect(screen.getAllByText('…')).toHaveLength(2);

    // Ubah page size ke 25 -> mengirim limit=25 & page=1
    const limitSelect = screen.getByLabelText('Jumlah catatan per halaman');
    expect(limitSelect).toHaveValue('10');
    fireEvent.change(limitSelect, { target: { value: '25' } });

    await waitFor(() => {
      const last = listUrls(fetchMock).at(-1)!;
      expect(last).toContain('limit=25');
      expect(last).toContain('page=1');
    });
    expect(
      await screen.findByText('Menampilkan 1–25 dari 82 catatan'),
    ).toBeInTheDocument();
  });

  it('mendukung preset Hari ini, Minggu ini, Bulan ini, Semua dan chip filter aktif yang bisa dihapus per item', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([FIX]),
      'GET /logs': () => res(makePaginatedLogs(1, 10, 3, 3)),
    });

    renderLogs(`/logs?search=nest&tagId=${FIX_ID}`);
    await screen.findByText('Catatan halaman 1 nomor 1');

    // Preset "Hari ini" -> from=2026-11-11&to=2026-11-11
    const todayPreset = screen.getByRole('button', { name: 'Hari ini' });
    fireEvent.click(todayPreset);
    await waitFor(() => {
      const last = listUrls(fetchMock).at(-1)!;
      expect(last).toContain('from=2026-11-11');
      expect(last).toContain('to=2026-11-11');
    });
    expect(todayPreset).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', {
        name: 'Hapus filter tanggal Hari ini (11 Nov 2026)',
      }),
    ).toBeInTheDocument();

    // Preset "Minggu ini" -> from=2026-11-09&to=2026-11-11
    const weekPreset = screen.getByRole('button', { name: 'Minggu ini' });
    fireEvent.click(weekPreset);
    await waitFor(() => {
      const last = listUrls(fetchMock).at(-1)!;
      expect(last).toContain('from=2026-11-09');
      expect(last).toContain('to=2026-11-11');
    });
    expect(weekPreset).toHaveAttribute('aria-pressed', 'true');

    // Preset "Bulan ini" -> from=2026-11-01&to=2026-11-11
    const monthPreset = screen.getByRole('button', { name: 'Bulan ini' });
    fireEvent.click(monthPreset);
    await waitFor(() => {
      const last = listUrls(fetchMock).at(-1)!;
      expect(last).toContain('from=2026-11-01');
      expect(last).toContain('to=2026-11-11');
    });
    expect(monthPreset).toHaveAttribute('aria-pressed', 'true');

    // Hapus chip pencarian saja -> tag & tanggal tetap aktif
    fireEvent.click(
      screen.getByRole('button', { name: 'Hapus filter pencarian nest' }),
    );
    await waitFor(() => {
      const last = listUrls(fetchMock).at(-1)!;
      expect(last).not.toContain('search=');
      expect(last).toContain(`tagId=${FIX_ID}`);
      expect(last).toContain('from=2026-11-01');
    });

    // Preset "Semua" menghapus rentang tanggal
    fireEvent.click(screen.getByRole('button', { name: 'Semua' }));
    await waitFor(() => {
      const last = listUrls(fetchMock).at(-1)!;
      expect(last).not.toContain('from=');
      expect(last).not.toContain('to=');
    });
  });

  it('menormalisasi URL tidak valid (anti-NaN) dan mengarahkan halaman melebihi total ke halaman terakhir', async () => {
    const fetchMock = stubApi({
      'GET /tags': () => res([FIX]),
      'GET /logs': (url: string) => {
        const u = new URL(url, 'http://localhost');
        const p = Number(u.searchParams.get('page') || '1');
        // Total 25 -> totalPages 3
        return res(makePaginatedLogs(Math.min(p, 3), 10, 25, p > 3 ? 0 : 5));
      },
    });

    renderLogs('/logs?page=99&limit=77&from=bukan-tanggal');

    await waitFor(() => {
      const urls = listUrls(fetchMock);
      // Limit invalid dinormalisasi ke 10, tanggal invalid dibuang, lalu page 99 dinormalisasi ke page 3
      expect(urls.some((u) => u.includes('limit=10') && !u.includes('from='))).toBe(
        true,
      );
      expect(urls.some((u) => u.includes('page=3'))).toBe(true);
    });
  });

  it('membuang tagId bukan UUID dan membatasi search > 100 karakter sebelum request ke API', async () => {
    const overlongSearch = 'x'.repeat(135);
    const expectedSearch = 'x'.repeat(100);

    const fetchMock = stubApi({
      'GET /tags': () => res([FIX]),
      'GET /logs': () => res(makePaginatedLogs(1, 10, 1, 1)),
    });

    renderLogs(`/logs?tagId=bukan-uuid&search=${overlongSearch}`);

    expect(
      await screen.findByText('Catatan halaman 1 nomor 1'),
    ).toBeInTheDocument();

    const urls = listUrls(fetchMock);
    expect(urls.length).toBeGreaterThan(0);
    for (const rawUrl of urls) {
      const parsed = new URL(rawUrl, 'http://localhost');
      expect(parsed.searchParams.get('tagId')).toBeNull();
      expect(parsed.searchParams.get('search')).toBe(expectedSearch);
    }

    // Input & chip hanya menampilkan versi ternormalisasi 100 karakter dan tanpa chip tagId tak valid
    expect(screen.getByPlaceholderText(/Cari deskripsi logbook/i)).toHaveValue(
      expectedSearch,
    );
    expect(
      screen.queryByRole('button', { name: /Hapus filter tag/i }),
    ).not.toBeInTheDocument();
  });

  it('menampilkan skeleton berlabel aksesibel saat memuat dan ErrorState dengan retry saat gagal', async () => {
    let fail = true;
    stubApi({
      'GET /tags': () => res([]),
      'GET /logs': () =>
        fail
          ? res({ error: 'Internal Server Error' }, 500)
          : res(makePaginatedLogs(1, 10, 1, 1)),
    });

    renderLogs('/logs');

    expect(
      screen.getByRole('status', { name: 'Memuat daftar logbook...' }),
    ).toBeInTheDocument();

    expect(await screen.findByText('Gagal Memuat Logbook')).toBeInTheDocument();

    fail = false;
    fireEvent.click(screen.getByRole('button', { name: /Coba Lagi/i }));
    expect(
      await screen.findByText('Catatan halaman 1 nomor 1'),
    ).toBeInTheDocument();
  });
});
