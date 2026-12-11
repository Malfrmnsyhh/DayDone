import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  configureMock,
  hasPlayServicesMock,
  signInMock,
  signOutMock,
  isErrorWithCodeMock,
  isSuccessResponseMock,
} = vi.hoisted(() => ({
  configureMock: vi.fn(),
  hasPlayServicesMock: vi.fn(),
  signInMock: vi.fn(),
  signOutMock: vi.fn(),
  isErrorWithCodeMock: vi.fn(),
  isSuccessResponseMock: vi.fn(),
}));

vi.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: configureMock,
    hasPlayServices: hasPlayServicesMock,
    signIn: signInMock,
    signOut: signOutMock,
  },
  isErrorWithCode: isErrorWithCodeMock,
  isSuccessResponse: isSuccessResponseMock,
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  },
}));

describe('google-signin helper (mobile)', () => {
  const originalWebClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    hasPlayServicesMock.mockResolvedValue(true);
    signOutMock.mockResolvedValue(null);
    isErrorWithCodeMock.mockReturnValue(false);
    isSuccessResponseMock.mockReturnValue(true);
  });

  afterEach(() => {
    if (originalWebClientId === undefined) {
      delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    } else {
      process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = originalWebClientId;
    }
  });

  it('melempar error jelas jika EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID belum diisi', async () => {
    delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    const { requestGoogleServerAuthCode } = await import('./google-signin');

    await expect(requestGoogleServerAuthCode()).rejects.toThrow(
      'Konfigurasi EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID belum diisi di apps/mobile/.env.',
    );
    expect(configureMock).not.toHaveBeenCalled();
  });

  it('mengonfigurasi SDK Google dengan scope drive.file dan mengembalikan serverAuthCode', async () => {
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'test-web-client-id.apps.googleusercontent.com';
    signInMock.mockResolvedValue({
      type: 'success',
      data: { serverAuthCode: 'auth-code-123' },
    });

    const { requestGoogleServerAuthCode } = await import('./google-signin');
    const code = await requestGoogleServerAuthCode();

    expect(code).toBe('auth-code-123');
    expect(configureMock).toHaveBeenCalledWith({
      webClientId: 'test-web-client-id.apps.googleusercontent.com',
      offlineAccess: true,
      forceCodeForRefreshToken: true,
      scopes: ['https://www.googleapis.com/auth/drive.file'],
    });
    expect(signOutMock).not.toHaveBeenCalled();
  });

  it('memanggil signOut Google terlebih dahulu saat forcePrompt=true', async () => {
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'test-web-client-id';
    signInMock.mockResolvedValue({
      type: 'success',
      data: { serverAuthCode: 'reconnected-code-456' },
    });

    const { requestGoogleServerAuthCode } = await import('./google-signin');
    const code = await requestGoogleServerAuthCode({ forcePrompt: true });

    expect(signOutMock).toHaveBeenCalledTimes(1);
    expect(code).toBe('reconnected-code-456');
  });

  it('mengembalikan null jika pengguna membatalkan login Google', async () => {
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'test-web-client-id';
    const cancelError = { code: 'SIGN_IN_CANCELLED' };
    signInMock.mockRejectedValue(cancelError);
    isErrorWithCodeMock.mockReturnValue(true);

    const { requestGoogleServerAuthCode } = await import('./google-signin');
    await expect(requestGoogleServerAuthCode()).resolves.toBeNull();
  });

  it('memetakan PLAY_SERVICES_NOT_AVAILABLE dan ketiadaan serverAuthCode ke pesan Indonesia yang rapi', async () => {
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'test-web-client-id';
    const playServicesError = { code: 'PLAY_SERVICES_NOT_AVAILABLE' };
    hasPlayServicesMock.mockRejectedValueOnce(playServicesError);
    isErrorWithCodeMock.mockReturnValueOnce(true);

    const { requestGoogleServerAuthCode } = await import('./google-signin');
    await expect(requestGoogleServerAuthCode()).rejects.toThrow(
      'Google Play Services tidak tersedia atau perlu diperbarui di perangkat ini.',
    );

    signInMock.mockResolvedValueOnce({
      type: 'success',
      data: { serverAuthCode: null },
    });
    await expect(requestGoogleServerAuthCode()).rejects.toThrow(
      'Google tidak mengembalikan kode otorisasi. Pastikan Web Client ID dan SHA-1 sudah benar.',
    );
  });
});
