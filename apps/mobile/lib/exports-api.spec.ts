import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fsState = vi.hoisted(() => ({
  files: [] as Array<{
    uri: string;
    exists: boolean;
    create: ReturnType<typeof vi.fn>;
    write: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  }>,
  writeError: null as Error | null,
  /** Nilai awal `exists` untuk File baru (mensimulasikan berkas lama di cache). */
  existsInitially: false,
}));

vi.mock('expo-secure-store', () => {
  let store: Record<string, string> = {};
  return {
    getItemAsync: vi.fn(async (key: string) => store[key] ?? null),
    setItemAsync: vi.fn(async (key: string, value: string) => {
      store[key] = value;
    }),
    deleteItemAsync: vi.fn(async (key: string) => {
      delete store[key];
    }),
    __resetStore: () => {
      store = {};
    },
  };
});

vi.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache/' },
  File: class {
    uri: string;
    exists = fsState.existsInitially;
    create = vi.fn(() => {
      this.exists = true;
    });
    write = vi.fn(async () => {
      if (fsState.writeError) throw fsState.writeError;
    });
    delete = vi.fn(() => {
      this.exists = false;
    });
    constructor(base: string, name: string) {
      this.uri = `${base}${name}`;
      fsState.files.push(this);
    }
  },
}));

const sharing = vi.hoisted(() => ({
  isAvailableAsync: vi.fn(),
  shareAsync: vi.fn(),
}));
vi.mock('expo-sharing', () => sharing);

import * as SecureStore from 'expo-secure-store';
import { ApiError, clearSession, setSession } from './api-client';
import {
  buildExportEndpoint,
  exportMonthlyLogs,
  ExportError,
  getExportErrorMessage,
  getExportTimeZone,
  SHARING_UNAVAILABLE_MESSAGE,
} from './exports-api';

const user = {
  id: 'u-1',
  email: 'a@example.com',
  name: 'A',
  avatarUrl: null,
  driveStatus: 'CONNECTED' as const,
};

function fileResponse(body = 'FILE-BYTES') {
  return new Response(new TextEncoder().encode(body), { status: 200 });
}

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('exports-api (mobile)', () => {
  const mockFetch = vi.fn();

  beforeEach(async () => {
    vi.clearAllMocks();
    fsState.files.length = 0;
    fsState.writeError = null;
    fsState.existsInitially = false;
    (SecureStore as unknown as { __resetStore: () => void }).__resetStore();
    await clearSession();
    setSession('token-lama', user);
    vi.stubGlobal('fetch', mockFetch);
    sharing.isAvailableAsync.mockResolvedValue(true);
    sharing.shareAsync.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('helper murni', () => {
    it('buildExportEndpoint: path + query month, format, tz', () => {
      const endpoint = buildExportEndpoint('2026-11', 'pdf', 'Asia/Jakarta');
      const url = new URL(`http://x${endpoint}`);
      expect(url.pathname).toBe('/logs/export');
      expect(url.searchParams.get('month')).toBe('2026-11');
      expect(url.searchParams.get('format')).toBe('pdf');
      expect(url.searchParams.get('tz')).toBe('Asia/Jakarta');
    });

    it('getExportTimeZone: zona waktu perangkat', () => {
      expect(getExportTimeZone()).toBe(
        Intl.DateTimeFormat().resolvedOptions().timeZone,
      );
    });

    it('getExportTimeZone: fallback Asia/Jakarta bila Intl kosong atau error', () => {
      vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(
        () => ({ resolvedOptions: () => ({ timeZone: undefined }) }) as never,
      );
      expect(getExportTimeZone()).toBe('Asia/Jakarta');
      vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => {
        throw new Error('Intl rusak');
      });
      expect(getExportTimeZone()).toBe('Asia/Jakarta');
    });

    it('getExportErrorMessage: ApiError, ExportError, TypeError, lainnya', () => {
      expect(
        getExportErrorMessage(new ApiError({ statusCode: 400, message: 'Bulan salah' })),
      ).toBe('Bulan salah');
      expect(getExportErrorMessage(new ExportError('Pesan ramah'))).toBe('Pesan ramah');
      expect(getExportErrorMessage(new TypeError('Network request failed'))).toContain(
        'Tidak dapat terhubung ke server',
      );
      expect(getExportErrorMessage(new Error('boom'))).toBe(
        'Gagal menyiapkan rekap. Silakan coba lagi.',
      );
    });
  });

  describe('exportMonthlyLogs', () => {
    it('PDF: query lengkap + Bearer, tulis ke cache, buka share sheet dengan mime/UTI/nama benar', async () => {
      mockFetch.mockResolvedValueOnce(fileResponse('%PDF-bytes'));

      const result = await exportMonthlyLogs({ month: '2026-11', format: 'pdf' });

      const [url, init] = mockFetch.mock.calls[0];
      const parsed = new URL(url as string);
      expect(parsed.pathname).toMatch(/\/logs\/export$/);
      expect(parsed.searchParams.get('month')).toBe('2026-11');
      expect(parsed.searchParams.get('format')).toBe('pdf');
      expect(parsed.searchParams.get('tz')).toBe(getExportTimeZone());
      expect(init.headers.Authorization).toBe('Bearer token-lama');

      expect(fsState.files).toHaveLength(1);
      const file = fsState.files[0];
      expect(file.uri).toBe('file:///cache/daydone-logbook-2026-11.pdf');
      expect(file.create).toHaveBeenCalledTimes(1);
      expect(file.write).toHaveBeenCalledTimes(1);
      const written = file.write.mock.calls[0][0] as Uint8Array;
      expect(new TextDecoder().decode(written)).toBe('%PDF-bytes');

      expect(sharing.shareAsync).toHaveBeenCalledWith(file.uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Rekap Logbook 2026-11',
        UTI: 'com.adobe.pdf',
      });
      expect(result).toEqual({
        fileUri: 'file:///cache/daydone-logbook-2026-11.pdf',
        fileName: 'daydone-logbook-2026-11.pdf',
      });
    });

    it('DOCX: nama berkas .docx, mime dan UTI Word', async () => {
      mockFetch.mockResolvedValueOnce(fileResponse('PK-bytes'));

      const result = await exportMonthlyLogs({ month: '2026-12', format: 'docx' });

      expect(result.fileName).toBe('daydone-logbook-2026-12.docx');
      expect(sharing.shareAsync).toHaveBeenCalledWith(
        'file:///cache/daydone-logbook-2026-12.docx',
        {
          mimeType:
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          dialogTitle: 'Rekap Logbook 2026-12',
          UTI: 'org.openxmlformats.wordprocessingml.document',
        },
      );
    });

    it('401: refresh sekali lalu mengulang unduhan dengan token baru', async () => {
      await SecureStore.setItemAsync('daydone_mobile_rt', 'rt-lama');
      mockFetch
        .mockResolvedValueOnce(jsonResponse({ message: 'Unauthorized' }, 401))
        .mockResolvedValueOnce(
          jsonResponse({ accessToken: 'token-baru', refreshToken: 'rt-baru', user }, 200),
        )
        .mockResolvedValueOnce(fileResponse('%PDF-ok'));

      const result = await exportMonthlyLogs({ month: '2026-11', format: 'pdf' });

      expect(result.fileName).toBe('daydone-logbook-2026-11.pdf');
      expect(mockFetch).toHaveBeenCalledTimes(3);
      expect(mockFetch.mock.calls[1][0]).toContain('/auth/refresh');
      expect(mockFetch.mock.calls[2][1].headers.Authorization).toBe('Bearer token-baru');
      expect(sharing.shareAsync).toHaveBeenCalledTimes(1);
    });

    it('401 lalu refresh gagal: SESSION_EXPIRED, tanpa berkas dan tanpa share sheet', async () => {
      await SecureStore.setItemAsync('daydone_mobile_rt', 'rt-lama');
      mockFetch
        .mockResolvedValueOnce(jsonResponse({ message: 'Unauthorized' }, 401))
        .mockResolvedValueOnce(jsonResponse({ message: 'invalid' }, 401));

      await expect(
        exportMonthlyLogs({ month: '2026-11', format: 'pdf' }),
      ).rejects.toMatchObject({ name: 'ApiError', statusCode: 401, code: 'SESSION_EXPIRED' });

      expect(fsState.files).toHaveLength(0);
      expect(sharing.shareAsync).not.toHaveBeenCalled();
    });

    it('400 dan 500 JSON: ApiError berpesan Indonesia, tidak ada berkas tertulis', async () => {
      mockFetch.mockResolvedValueOnce(
        jsonResponse(
          { statusCode: 400, error: 'Bad Request', message: ['month: Format month harus YYYY-MM'] },
          400,
        ),
      );
      const badRequest = await exportMonthlyLogs({ month: '2026-13', format: 'pdf' }).catch(
        (e) => e,
      );
      expect(badRequest).toBeInstanceOf(ApiError);
      expect(badRequest.statusCode).toBe(400);
      expect(badRequest.message).toContain('Format month harus YYYY-MM');

      mockFetch.mockResolvedValueOnce(
        jsonResponse({ statusCode: 500, message: 'Internal server error' }, 500),
      );
      const serverError = await exportMonthlyLogs({ month: '2026-11', format: 'docx' }).catch(
        (e) => e,
      );
      expect(serverError).toBeInstanceOf(ApiError);
      expect(serverError.statusCode).toBe(500);

      expect(fsState.files).toHaveLength(0);
      expect(sharing.shareAsync).not.toHaveBeenCalled();
    });

    it('Sharing tidak tersedia: error ramah, tanpa fetch dan tanpa berkas', async () => {
      sharing.isAvailableAsync.mockResolvedValue(false);

      const error = await exportMonthlyLogs({ month: '2026-11', format: 'pdf' }).catch(
        (e) => e,
      );

      expect(error).toBeInstanceOf(ExportError);
      expect(error.message).toBe(SHARING_UNAVAILABLE_MESSAGE);
      expect(mockFetch).not.toHaveBeenCalled();
      expect(fsState.files).toHaveLength(0);
      expect(sharing.shareAsync).not.toHaveBeenCalled();
    });

    it('gagal menulis berkas: berkas sisa dihapus dan share sheet tidak dibuka', async () => {
      mockFetch.mockResolvedValueOnce(fileResponse());
      fsState.writeError = new Error('disk penuh');

      await expect(
        exportMonthlyLogs({ month: '2026-11', format: 'pdf' }),
      ).rejects.toThrow('disk penuh');

      expect(fsState.files[0].delete).toHaveBeenCalledTimes(1);
      expect(sharing.shareAsync).not.toHaveBeenCalled();
    });

    it('berkas lama pada bulan yang sama ditimpa sebelum ditulis ulang', async () => {
      mockFetch.mockResolvedValueOnce(fileResponse());
      fsState.existsInitially = true; // berkas bulan ini dari ekspor sebelumnya

      await exportMonthlyLogs({ month: '2026-11', format: 'pdf' });

      const file = fsState.files[0];
      expect(file.delete).toHaveBeenCalledTimes(1); // dihapus sebelum create
      expect(file.create).toHaveBeenCalledTimes(1);
      expect(file.write).toHaveBeenCalledTimes(1);
      expect(
        file.delete.mock.invocationCallOrder[0],
      ).toBeLessThan(file.create.mock.invocationCallOrder[0]);
      expect(sharing.shareAsync).toHaveBeenCalledTimes(1);
    });
  });
});