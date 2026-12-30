import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultMockUser, TestWrapper } from '../../test/test-utils.js';
import { DriveBanner } from './drive-banner.js';

const TEST_GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';

describe('DriveBanner Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete (window as unknown as { google?: unknown }).google;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    delete (window as unknown as { google?: unknown }).google;
  });

  it('tidak menampilkan banner bila user.driveStatus === CONNECTED', () => {
    const { container } = render(
      <TestWrapper authValue={{ user: { ...defaultMockUser, driveStatus: 'CONNECTED' } }}>
        <DriveBanner />
      </TestWrapper>,
    );

    expect(container.firstChild).toBeNull();
  });

  it('menampilkan banner peringatan kuning bila status NEEDS_RECONNECT', () => {
    render(
      <TestWrapper
        authValue={{ user: { ...defaultMockUser, driveStatus: 'NEEDS_RECONNECT' } }}
      >
        <DriveBanner />
      </TestWrapper>,
    );

    expect(
      screen.getByText('Akses Google Drive Perlu Dihubungkan Ulang'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Hubungkan Ulang Drive/i }),
    ).toBeInTheDocument();
  });

  it('menampilkan banner biru bila status NOT_CONNECTED', () => {
    render(
      <TestWrapper
        authValue={{ user: { ...defaultMockUser, driveStatus: 'NOT_CONNECTED' } }}
      >
        <DriveBanner />
      </TestWrapper>,
    );

    expect(
      screen.getByText('Akses Google Drive Belum Terhubung'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Hubungkan Google Drive/i }),
    ).toBeInTheDocument();
  });

  it('memanggil GIS initCodeClient dengan prompt: "consent" saat tombol diklik', () => {
    vi.stubEnv('VITE_GOOGLE_WEB_CLIENT_ID', TEST_GOOGLE_CLIENT_ID);

    const mockRequestCode = vi.fn();
    const mockInitCodeClient = vi.fn().mockReturnValue({ requestCode: mockRequestCode });

    (window as unknown as { google: unknown }).google = {
      accounts: {
        oauth2: {
          initCodeClient: mockInitCodeClient,
        },
      },
    };

    render(
      <TestWrapper
        authValue={{ user: { ...defaultMockUser, driveStatus: 'NEEDS_RECONNECT' } }}
      >
        <DriveBanner />
      </TestWrapper>,
    );

    const btn = screen.getByRole('button', { name: /Hubungkan Ulang Drive/i });
    fireEvent.click(btn);

    expect(mockInitCodeClient).toHaveBeenCalledWith(
      expect.objectContaining({
        client_id: TEST_GOOGLE_CLIENT_ID,
        prompt: 'consent',
        scope: expect.stringContaining('https://www.googleapis.com/auth/drive.file'),
      }),
    );
    expect(mockRequestCode).toHaveBeenCalledTimes(1);
  });

  it('menampilkan pesan konfigurasi dan tidak memanggil GIS bila VITE_GOOGLE_WEB_CLIENT_ID kosong', () => {
    vi.stubEnv('VITE_GOOGLE_WEB_CLIENT_ID', '');

    const mockRequestCode = vi.fn();
    const mockInitCodeClient = vi.fn().mockReturnValue({ requestCode: mockRequestCode });

    (window as unknown as { google: unknown }).google = {
      accounts: {
        oauth2: {
          initCodeClient: mockInitCodeClient,
        },
      },
    };

    render(
      <TestWrapper
        authValue={{ user: { ...defaultMockUser, driveStatus: 'NEEDS_RECONNECT' } }}
      >
        <DriveBanner />
      </TestWrapper>,
    );

    const btn = screen.getByRole('button', { name: /Hubungkan Ulang Drive/i });
    fireEvent.click(btn);

    expect(
      screen.getByText('Konfigurasi VITE_GOOGLE_WEB_CLIENT_ID belum diatur.'),
    ).toBeInTheDocument();
    expect(mockInitCodeClient).not.toHaveBeenCalled();
    expect(mockRequestCode).not.toHaveBeenCalled();
  });
});

