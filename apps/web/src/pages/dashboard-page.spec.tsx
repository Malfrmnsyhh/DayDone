import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TestWrapper } from '../test/test-utils.js';
import { DashboardPage } from './dashboard-page.js';

function makeLog(index: number) {
  return {
    id: `log-${index}`,
    date: `2026-11-0${index}`,
    descriptionSnippet: `Catatan logbook ke-${index}`,
    attachmentCount: index === 1 ? 1 : 0,
    firstAttachmentThumbnailUrl:
      index === 1 ? 'https://cdn.example.com/foto.jpg' : null,
    tags: [],
    createdAt: '2026-11-05T00:00:00.000Z',
    updatedAt: '2026-11-05T00:00:00.000Z',
  };
}

describe('DashboardPage Component (Beranda /)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    // Senin, 9 November 2026 (waktu lokal)
    vi.setSystemTime(new Date(2026, 10, 9, 10, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('fokus pada hari ini, minggu ini, progress ringkas, hari kosong ringkas, dan maks. 5 logbook terbaru tanpa filter/pagination/ekspor besar', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes('/logs/stats')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            month: '2026-11',
            totalThisMonth: 2,
            totalAllTime: 82,
            loggedDates: ['2026-11-02', '2026-11-04'],
          }),
        };
      }
      if (url.includes('/logs/by-date/')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            id: 'log-today',
            date: '2026-11-09',
            description: 'Mengerjakan restruktur dashboard web',
            attachmentCount: 0,
            attachments: [],
            createdAt: '2026-11-09T00:00:00.000Z',
            updatedAt: '2026-11-09T00:00:00.000Z',
          }),
        };
      }
      if (url.includes('/logs')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: [1, 2, 3, 4, 5, 6].map(makeLog),
            meta: {
              page: 1,
              limit: 5,
              total: 82,
              totalPages: 17,
            },
          }),
        };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    });

    vi.stubGlobal('fetch', fetchMock);

    render(
      <TestWrapper>
        <DashboardPage />
      </TestWrapper>,
    );

    // Hero hari ini tampil dengan aksi lihat/ubah & header menampilkan aksi sekunder tanpa duplikat CTA utama
    await waitFor(() => {
      expect(
        screen.getByText(/Logbook Hari Ini Sudah Ditulis/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: 'Buka Logbook' })).toHaveAttribute(
      'href',
      '/logs/log-today',
    );
    expect(screen.getByRole('link', { name: 'Ubah Catatan' })).toHaveAttribute(
      'href',
      '/logs/log-today/edit',
    );
    expect(
      screen.getByRole('link', { name: 'Catat Tanggal Lain' }),
    ).toHaveAttribute('href', '/logs/new');
    expect(
      screen.queryByRole('link', { name: /Tulis Logbook Sekarang/i }),
    ).not.toBeInTheDocument();

    // Request logbook terbaru memakai limit=5
    const recentCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/logs?page=1&limit=5'),
    );
    expect(recentCall).toBeDefined();

    // Maksimal 5 logbook terbaru dirender + tautan "Lihat semua" ke /logs
    expect(screen.getAllByRole('link', { name: /Buka logbook tanggal/i })).toHaveLength(5);
    expect(screen.queryByText('Catatan logbook ke-6')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Lihat semua/i })).toHaveAttribute(
      'href',
      '/logs',
    );

    // Ringkasan hari kosong kompak -> tautan ke /recap (bukan dump seluruh pill)
    expect(screen.getByText('4 hari belum diisi')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Lihat di Rekap/i })).toHaveAttribute(
      'href',
      '/recap',
    );

    // Beranda TIDAK memuat filter lengkap, pagination, atau kartu ekspor besar
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Paginasi daftar logbook' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Ekspor Rekap Bulanan' }),
    ).not.toBeInTheDocument();
  });

  it('saat hari ini belum diisi, hanya menampilkan satu CTA utama di Hero tanpa tombol Catat Logbook duplikat dan tanpa ikon Sparkles', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes('/logs/stats')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            month: '2026-11',
            totalThisMonth: 1,
            totalAllTime: 1,
            loggedDates: ['2026-11-05'],
          }),
        };
      }
      if (url.includes('/logs/by-date/')) {
        return { ok: false, status: 404, json: async () => ({}) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: [makeLog(1)],
          meta: { page: 1, limit: 5, total: 1, totalPages: 1 },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <TestWrapper>
        <DashboardPage />
      </TestWrapper>,
    );

    const heroCta = await screen.findByRole('link', {
      name: /Tulis Logbook Sekarang/i,
    });
    expect(heroCta).toHaveAttribute('href', '/logs/new');
    // Tidak boleh ada ikon Sparkles pada CTA Hero
    expect(heroCta.querySelector('.lucide-sparkles')).toBeNull();
    // Tidak boleh ada CTA utama duplikat di header saat hari ini belum diisi
    expect(
      screen.queryByRole('link', { name: /^(Catat Logbook|Catat Tanggal Lain)$/i }),
    ).not.toBeInTheDocument();
  });

  it('menampilkan EmptyState yang mengarahkan membuat logbook pertama saat belum ada catatan', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes('/logs/stats')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            month: '2026-11',
            totalThisMonth: 0,
            totalAllTime: 0,
            loggedDates: [],
          }),
        };
      }
      if (url.includes('/logs/by-date/')) {
        return { ok: false, status: 404, json: async () => ({}) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: [],
          meta: { page: 1, limit: 5, total: 0, totalPages: 0 },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <TestWrapper>
        <DashboardPage />
      </TestWrapper>,
    );

    expect(await screen.findByText(/Belum Ada Logbook/i)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Tulis Logbook Pertama/i }),
    ).toHaveAttribute('href', '/logs/new');
  });

  it('menampilkan ErrorState dengan tombol coba lagi bila API logbook gagal', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes('/logs/stats')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            month: '2026-11',
            totalThisMonth: 0,
            totalAllTime: 0,
            loggedDates: [],
          }),
        };
      }
      if (url.includes('/logs/by-date/')) {
        return { ok: false, status: 404, json: async () => ({}) };
      }
      return {
        ok: false,
        status: 500,
        json: async () => ({ error: 'Internal Server Error' }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <TestWrapper>
        <DashboardPage />
      </TestWrapper>,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText(/Gagal Memuat Logbook/i)).toBeInTheDocument();
      expect(screen.getByText(/Coba Lagi/i)).toBeInTheDocument();
    });
  });

  it('thumbnail lampiran fallback ke placeholder bila gambar gagal dimuat (onError)', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes('/logs/stats')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            month: '2026-11',
            totalThisMonth: 1,
            totalAllTime: 1,
            loggedDates: ['2026-11-05'],
          }),
        };
      }
      if (url.includes('/logs/by-date/')) {
        return { ok: false, status: 404, json: async () => ({}) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: [makeLog(1)],
          meta: { page: 1, limit: 5, total: 1, totalPages: 1 },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <TestWrapper>
        <DashboardPage />
      </TestWrapper>,
    );

    const img = await screen.findByRole('img', { name: /Thumbnail lampiran/i });
    fireEvent.error(img);

    expect(
      screen.queryByRole('img', { name: /Thumbnail lampiran/i }),
    ).not.toBeInTheDocument();
  });
});
