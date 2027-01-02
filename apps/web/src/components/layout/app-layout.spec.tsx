import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultMockUser, TestWrapper } from '../../test/test-utils.js';
import { AppLayout } from './app-layout.js';

describe('AppLayout Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
  });

  it('menampilkan 6 menu sidebar dalam urutan Beranda, Jadwal, Logbook, Rekap, Tag & Kategori, Pengaturan beserta skip-link, status Drive, dan profil', () => {
    render(
      <TestWrapper initialEntries={['/']} routePath="/">
        <AppLayout />
      </TestWrapper>,
    );

    expect(
      screen.getByRole('link', { name: 'Lewati ke konten utama' }),
    ).toHaveAttribute('href', '#main-content');

    const nav = screen.getByRole('navigation', { name: 'Utama' });
    const navLinks = within(nav).getAllByRole('link');
    expect(navLinks.map((link) => link.textContent?.trim())).toEqual([
      'Beranda',
      'Jadwal',
      'Logbook',
      'Rekap',
      'Tag & Kategori',
      'Pengaturan',
    ]);

    const homeLink = screen.getByRole('link', { name: 'Beranda' });
    expect(homeLink).toHaveAttribute('aria-current', 'page');
    expect(homeLink).toHaveAttribute('href', '/');

    const scheduleLink = screen.getByRole('link', { name: 'Jadwal' });
    expect(scheduleLink).toHaveAttribute('href', '/schedule');
    expect(scheduleLink).not.toHaveAttribute('aria-current');

    const logsLink = screen.getByRole('link', { name: 'Logbook' });
    expect(logsLink).toHaveAttribute('href', '/logs');
    expect(logsLink).not.toHaveAttribute('aria-current');

    const recapLink = screen.getByRole('link', { name: 'Rekap' });
    expect(recapLink).toHaveAttribute('href', '/recap');
    expect(recapLink).not.toHaveAttribute('aria-current');

    const tagsLink = screen.getByRole('link', { name: 'Tag & Kategori' });
    expect(tagsLink).toHaveAttribute('href', '/tags');
    expect(tagsLink).not.toHaveAttribute('aria-current');

    const settingsLink = screen.getByRole('link', { name: 'Pengaturan' });
    expect(settingsLink).toHaveAttribute('href', '/settings');
    expect(settingsLink).not.toHaveAttribute('aria-current');

    expect(screen.getByText('Drive Terhubung')).toBeInTheDocument();
    expect(screen.getByText('Akmal Test')).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
  });

  it('menandai menu Jadwal aktif pada rute /schedule dan tidak mengaktifkan Beranda', () => {
    render(
      <TestWrapper initialEntries={['/schedule']} routePath="/schedule">
        <AppLayout />
      </TestWrapper>,
    );

    expect(screen.getByRole('link', { name: 'Jadwal' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Beranda' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(screen.getByRole('link', { name: 'Logbook' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('menandai Rekap aktif hanya di /recap dan Logbook aktif di /logs serta /logs/new tanpa mengaktifkan Beranda', () => {
    const { unmount } = render(
      <TestWrapper initialEntries={['/recap']} routePath="/recap">
        <AppLayout />
      </TestWrapper>,
    );

    expect(screen.getByRole('link', { name: 'Rekap' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Beranda' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(screen.getByRole('link', { name: 'Logbook' })).not.toHaveAttribute(
      'aria-current',
    );
    unmount();

    render(
      <TestWrapper initialEntries={['/logs/new']} routePath="/logs/new">
        <AppLayout />
      </TestWrapper>,
    );

    expect(screen.getByRole('link', { name: 'Logbook' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Beranda' })).not.toHaveAttribute(
      'aria-current',
    );
    expect(screen.getByRole('link', { name: 'Rekap' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('menandai menu Pengaturan aktif pada rute /settings dan menampilkan status Drive NEEDS_RECONNECT', () => {
    render(
      <TestWrapper
        initialEntries={['/settings']}
        routePath="/settings"
        authValue={{
          user: { ...defaultMockUser, driveStatus: 'NEEDS_RECONNECT' },
        }}
      >
        <AppLayout />
      </TestWrapper>,
    );

    expect(screen.getByRole('link', { name: 'Pengaturan' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByText('Perlu Hubungkan Ulang')).toBeInTheDocument();
  });

  it('memanggil fungsi logout saat tombol Keluar diklik', () => {
    const logoutMock = vi.fn();

    render(
      <TestWrapper
        initialEntries={['/']}
        routePath="/"
        authValue={{ logout: logoutMock }}
      >
        <AppLayout />
      </TestWrapper>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Keluar' }));
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it('membuka drawer mobile dengan status aktif yang sama, mendukung tutup via Escape dan klik backdrop', () => {
    render(
      <TestWrapper initialEntries={['/recap']} routePath="/recap">
        <AppLayout />
      </TestWrapper>,
    );

    const openBtn = screen.getByRole('button', { name: 'Buka menu' });
    expect(openBtn).toHaveAttribute('aria-expanded', 'false');

    // Buka drawer
    fireEvent.click(openBtn);
    expect(openBtn).toHaveAttribute('aria-expanded', 'true');
    const dialog = screen.getByRole('dialog', { name: 'Menu utama' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByRole('link', { name: 'Rekap' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      within(dialog).getByRole('link', { name: 'Beranda' }),
    ).not.toHaveAttribute('aria-current');

    // Tutup via Escape
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(
      screen.queryByRole('dialog', { name: 'Menu utama' }),
    ).not.toBeInTheDocument();
    expect(openBtn).toHaveAttribute('aria-expanded', 'false');

    // Buka lagi lalu tutup via backdrop
    fireEvent.click(openBtn);
    expect(
      screen.getByRole('dialog', { name: 'Menu utama' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('mobile-drawer-backdrop'));
    expect(
      screen.queryByRole('dialog', { name: 'Menu utama' }),
    ).not.toBeInTheDocument();
  });

  it('merender BrandMark logo Android secara dekoratif di sidebar, header mobile, dan drawer tanpa pembacaan ganda', () => {
    render(
      <TestWrapper initialEntries={['/']} routePath="/">
        <AppLayout />
      </TestWrapper>,
    );

    const initialMarks = screen.getAllByTestId('brand-mark');
    expect(initialMarks.length).toBe(2);
    for (const mark of initialMarks) {
      expect(mark).toHaveAttribute('aria-hidden', 'true');
      expect(mark.querySelector('img')).toHaveAttribute('alt', '');
    }
    expect(screen.queryByText('DD')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Buka menu' }));
    const dialog = screen.getByRole('dialog', { name: 'Menu utama' });
    const drawerMark = within(dialog).getByTestId('brand-mark');
    expect(drawerMark).toHaveAttribute('aria-hidden', 'true');
    expect(drawerMark.querySelector('img')).toHaveAttribute('alt', '');
  });
});
