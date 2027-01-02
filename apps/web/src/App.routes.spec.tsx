import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appRoutes } from './App.js';
import { AuthContext } from './auth/auth-context.js';
import { res, stubApi } from './test/api-stub.js';
import {
  createTestQueryClient,
  defaultMockAuthValue,
} from './test/test-utils.js';
import { ThemeProvider } from './theme/theme-context.js';

function renderRoute(initialEntry: string) {
  const router = createMemoryRouter(appRoutes, {
    initialEntries: [initialEntry],
  });
  const queryClient = createTestQueryClient();

  const view = render(
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={defaultMockAuthValue}>
          <RouterProvider router={router} />
        </AuthContext.Provider>
      </QueryClientProvider>
    </ThemeProvider>,
  );

  return { ...view, router };
}

describe('App routing & legacy bookmark redirects', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
    stubApi({
      'GET /tags': () => res([]),
      'GET /schedule/events': () => res([]),
      'GET /logs/stats': () =>
        res({
          month: '2026-11',
          totalThisMonth: 2,
          totalAllTime: 10,
          loggedDates: ['2026-11-05'],
        }),
      'GET /logs/by-date': () => res({}, 404),
      'GET /logs': () =>
        res({
          data: [],
          meta: { page: 1, limit: 10, total: 0, totalPages: 0 },
        }),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('mengarahkan /#daftar-logbook ke /logs (mempertahankan query) dengan navigasi Logbook aktif', async () => {
    const { router } = renderRoute('/?search=react#daftar-logbook');

    expect(
      await screen.findByRole('heading', { level: 1, name: /Logbook/i }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/logs');
    expect(router.state.location.search).toBe('?search=react');
    expect(screen.getByRole('link', { name: 'Logbook' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Beranda' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('mengarahkan /#rekap ke /recap dengan navigasi Rekap aktif', async () => {
    const { router } = renderRoute('/#rekap');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rekap Bulanan' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/recap');
    expect(screen.getByRole('link', { name: 'Rekap' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Beranda' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('menyediakan rute terpisah /, /schedule, /logs, dan /recap di dalam AppLayout', async () => {
    const { unmount } = renderRoute('/');
    expect(
      await screen.findByRole('heading', { level: 1, name: /Halo, Akmal/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Beranda' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    unmount();

    const scheduleView = renderRoute('/schedule');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Jadwal Kegiatan' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Jadwal' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    scheduleView.unmount();

    const logsView = renderRoute('/logs');
    expect(
      await screen.findByRole('heading', { level: 1, name: /Logbook/i }),
    ).toBeInTheDocument();
    logsView.unmount();

    renderRoute('/recap');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rekap Bulanan' }),
    ).toBeInTheDocument();
  });
});
