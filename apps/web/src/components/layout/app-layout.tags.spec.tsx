import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TestWrapper } from '../../test/test-utils.js';
import { AppLayout } from './app-layout.js';

function renderAt(path: string, routePath: string) {
  return render(
    <TestWrapper initialEntries={[path]} routePath={routePath}>
      <AppLayout />
    </TestWrapper>,
  );
}

describe('AppLayout: navigasi Tag & Kategori', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
  });

  it('menampilkan item "Tag & Kategori" ke /tags di sidebar, tidak aktif di beranda', () => {
    renderAt('/', '/');

    const link = screen.getByRole('link', { name: 'Tag & Kategori' });
    expect(link).toHaveAttribute('href', '/tags');
    expect(link).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Beranda' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('item Tag & Kategori aktif di /tags dan menonaktifkan item lain', () => {
    renderAt('/tags', '/tags');

    expect(screen.getByRole('link', { name: 'Tag & Kategori' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Beranda' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(screen.getByRole('link', { name: 'Logbook' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(screen.getByRole('link', { name: 'Rekap' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('tetap aktif pada /tags/:id (halaman koleksi tag)', () => {
    renderAt('/tags/tag-fix', '/tags/:id');

    expect(screen.getByRole('link', { name: 'Tag & Kategori' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('muncul juga di Mobile Drawer dengan state aktif yang sama', () => {
    renderAt('/tags/tag-fix', '/tags/:id');

    fireEvent.click(screen.getByRole('button', { name: 'Buka menu' }));
    const drawer = screen.getByRole('dialog', { name: 'Menu utama' });
    const link = within(drawer).getByRole('link', { name: 'Tag & Kategori' });

    expect(link).toHaveAttribute('href', '/tags');
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('menu lain tidak terpengaruh: /settings dan /logs/:id tidak mengaktifkan Tag & Kategori', () => {
    const { unmount } = renderAt('/settings', '/settings');
    expect(
      screen.getByRole('link', { name: 'Tag & Kategori' }),
    ).not.toHaveAttribute('aria-current');
    unmount();

    renderAt('/logs/abc', '/logs/:id');
    expect(
      screen.getByRole('link', { name: 'Tag & Kategori' }),
    ).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'Logbook' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});
