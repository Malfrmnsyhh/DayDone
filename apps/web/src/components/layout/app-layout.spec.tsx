import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultMockUser, TestWrapper } from '../../test/test-utils.js';
import { AppLayout } from './app-layout.js';

describe('AppLayout Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.scrollTo = vi.fn();
  });

  it('menampilkan sidebar navigasi, skip-link, status Google Drive, dan profil pengguna', () => {
    render(
      <TestWrapper initialEntries={['/']} routePath="/">
        <AppLayout />
      </TestWrapper>,
    );

    expect(
      screen.getByRole('link', { name: 'Lewati ke konten utama' }),
    ).toHaveAttribute('href', '#main-content');

    const homeLink = screen.getByRole('link', { name: 'Hari Ini & Ringkasan' });
    expect(homeLink).toHaveAttribute('aria-current', 'page');
    expect(homeLink).toHaveAttribute('href', '/');

    const logsLink = screen.getByRole('link', { name: 'Daftar Logbook' });
    expect(logsLink).toHaveAttribute('href', '/#daftar-logbook');
    expect(logsLink).not.toHaveAttribute('aria-current');

    const settingsLink = screen.getByRole('link', { name: 'Pengaturan' });
    expect(settingsLink).toHaveAttribute('href', '/settings');

    expect(screen.getByText('Drive Terhubung')).toBeInTheDocument();
    expect(screen.getByText('Akmal Test')).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();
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

  it('membuka drawer mobile, mendukung tutup via tombol Escape dan klik backdrop', () => {
    render(
      <TestWrapper initialEntries={['/']} routePath="/">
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

    // Tutup via Escape
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Menu utama' })).not.toBeInTheDocument();
    expect(openBtn).toHaveAttribute('aria-expanded', 'false');

    // Buka lagi lalu tutup via backdrop
    fireEvent.click(openBtn);
    expect(screen.getByRole('dialog', { name: 'Menu utama' })).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('mobile-drawer-backdrop'));
    expect(screen.queryByRole('dialog', { name: 'Menu utama' })).not.toBeInTheDocument();
  });
});
