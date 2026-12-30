import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultMockUser, TestWrapper } from '../test/test-utils.js';
import { SettingsPage } from './settings-page.js';

describe('SettingsPage Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete (window as unknown as { google?: unknown }).google;
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    delete (window as unknown as { google?: unknown }).google;
  });

  it('menampilkan informasi pengguna dan kartu status Google Drive', () => {
    render(
      <TestWrapper
        authValue={{
          user: {
            ...defaultMockUser,
            name: 'Budi Santoso',
            email: 'budi@kampus.ac.id',
            driveStatus: 'CONNECTED',
          },
        }}
      >
        <SettingsPage />
      </TestWrapper>,
    );

    expect(screen.getByText('Pengaturan Akun')).toBeInTheDocument();
    expect(screen.getByText('Budi Santoso')).toBeInTheDocument();
    expect(screen.getByText('budi@kampus.ac.id')).toBeInTheDocument();
    expect(screen.getByText('Terhubung')).toBeInTheDocument();
    expect(screen.getByText('Hapus Akun Permanen')).toBeInTheDocument();
  });

  it('membuka modal konfirmasi hapus akun dan memvalidasi pengetikan kata "HAPUS"', async () => {
    let deletedMe = false;
    const fetchMock = vi.fn().mockImplementation(async (url: string, opts?: any) => {
      if (url.includes('/users/me') && opts?.method === 'DELETE') {
        const body = JSON.parse(opts.body);
        if (body.confirm === 'HAPUS') {
          deletedMe = true;
          return { ok: true, status: 204 };
        }
      }
      return { ok: true, status: 200, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <TestWrapper>
        <SettingsPage />
      </TestWrapper>,
    );

    // Klik tombol buka dialog hapus akun
    const openModalBtn = screen.getByRole('button', { name: /Hapus Akun Saya/i });
    fireEvent.click(openModalBtn);

    // Dialog muncul
    expect(screen.getByText('Konfirmasi Hapus Akun')).toBeInTheDocument();
    const confirmInput = screen.getByPlaceholderText('HAPUS');
    const executeBtn = screen.getByRole('button', { name: 'Hapus Akun Permanen' });

    // Tombol masih disabled sebelum mengetik HAPUS
    expect(executeBtn).toBeDisabled();

    // Ketik kata yang salah
    fireEvent.change(confirmInput, { target: { value: 'hapus' } });
    expect(executeBtn).toBeDisabled();

    // Ketik HAPUS huruf kapital persis
    fireEvent.change(confirmInput, { target: { value: 'HAPUS' } });
    expect(executeBtn).not.toBeDisabled();

    // Klik tombol eksekusi hapus
    fireEvent.click(executeBtn);

    await waitFor(() => {
      expect(deletedMe).toBe(true);
    });
  });

  it('dapat menutup modal konfirmasi hapus akun dengan tombol Escape', () => {
    render(
      <TestWrapper>
        <SettingsPage />
      </TestWrapper>,
    );

    const openModalBtn = screen.getByRole('button', { name: /Hapus Akun Saya/i });
    fireEvent.click(openModalBtn);

    expect(screen.getByText('Konfirmasi Hapus Akun')).toBeInTheDocument();
    const confirmInput = screen.getByPlaceholderText('HAPUS');

    fireEvent.keyDown(confirmInput, { key: 'Escape' });

    expect(screen.queryByText('Konfirmasi Hapus Akun')).not.toBeInTheDocument();
  });

  it('switcher tema Light / Dark / System memperbarui radio aktif dan atribut data-theme', () => {
    render(
      <TestWrapper>
        <SettingsPage />
      </TestWrapper>,
    );

    const lightRadio = screen.getByRole('radio', { name: 'Terang' });
    const darkRadio = screen.getByRole('radio', { name: 'Gelap' });
    const systemRadio = screen.getByRole('radio', { name: 'Sistem' });

    expect(lightRadio).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();

    fireEvent.click(darkRadio);
    expect(darkRadio).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('Dark');

    fireEvent.click(systemRadio);
    expect(systemRadio).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(lightRadio);
    expect(lightRadio).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
  });

  it('tombol rekoneksi Google Drive memanggil GIS initCodeClient dengan prompt: "consent"', () => {
    vi.stubEnv('VITE_GOOGLE_WEB_CLIENT_ID', 'test-client-id');
    const requestCodeMock = vi.fn();
    const initCodeClientMock = vi
      .fn()
      .mockReturnValue({ requestCode: requestCodeMock });

    (window as unknown as { google: unknown }).google = {
      accounts: {
        oauth2: {
          initCodeClient: initCodeClientMock,
        },
      },
    };

    render(
      <TestWrapper
        authValue={{
          user: { ...defaultMockUser, driveStatus: 'NEEDS_RECONNECT' },
        }}
      >
        <SettingsPage />
      </TestWrapper>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Hubungkan Ulang/i }));

    expect(initCodeClientMock).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: 'consent',
        scope: expect.stringContaining('https://www.googleapis.com/auth/drive.file'),
      }),
    );
    expect(requestCodeMock).toHaveBeenCalledTimes(1);
  });
});

