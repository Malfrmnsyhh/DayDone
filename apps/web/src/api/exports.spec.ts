import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './api-error.js';
import { clearSession, setSession } from './client.js';
import { downloadMonthlyExport, getExportTimeZone } from './exports.js';

const user = {
  id: 'u-1',
  email: 'a@example.com',
  name: 'A',
  avatarUrl: null,
  driveStatus: 'CONNECTED' as const,
};

function fileResponse(disposition: string | null, body = 'FILE-BYTES') {
  const headers = new Headers();
  if (disposition) headers.set('Content-Disposition', disposition);
  return new Response(new Blob([body]), { status: 200, headers });
}

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('downloadMonthlyExport', () => {
  let createObjectURL: ReturnType<typeof vi.fn>;
  let revokeObjectURL: ReturnType<typeof vi.fn>;
  let clickSpy: ReturnType<typeof vi.spyOn>;
  let downloadedNames: string[];
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    clearSession();
    setSession('token-lama', user);

    createObjectURL = vi.fn(() => 'blob:daydone-test');
    revokeObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = revokeObjectURL as unknown as typeof URL.revokeObjectURL;

    downloadedNames = [];
    clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloadedNames.push(this.download);
      });
  });

  afterEach(() => {
    clickSpy.mockRestore();
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
    vi.unstubAllGlobals();
    vi.useRealTimers();
    clearSession();
  });

  it('PDF: query lengkap, Bearer, nama dari header, revokeObjectURL dipanggil', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        fileResponse('attachment; filename="daydone-logbook-2026-11.pdf"'),
      );
    vi.stubGlobal('fetch', fetchMock);

    const name = await downloadMonthlyExport('2026-11', 'pdf');

    expect(name).toBe('daydone-logbook-2026-11.pdf');
    const [url, init] = fetchMock.mock.calls[0];
    const parsed = new URL(url as string);
    expect(parsed.pathname).toMatch(/\/logs\/export$/);
    expect(parsed.searchParams.get('month')).toBe('2026-11');
    expect(parsed.searchParams.get('format')).toBe('pdf');
    expect(parsed.searchParams.get('tz')).toBe(getExportTimeZone());
    expect(init.headers.Authorization).toBe('Bearer token-lama');

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(downloadedNames).toEqual(['daydone-logbook-2026-11.pdf']);
    expect(document.querySelector('a[download]')).toBeNull();
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:daydone-test');
  });

  it('DOCX tanpa Content-Disposition memakai buildExportFileName', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fileResponse(null)));

    const name = await downloadMonthlyExport('2026-12', 'docx');

    expect(name).toBe('daydone-logbook-2026-12.docx');
    expect(downloadedNames).toEqual(['daydone-logbook-2026-12.docx']);
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
  });

  it('401: refresh sekali lalu mengulang unduhan dengan token baru', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ statusCode: 401, message: 'Unauthorized' }, 401),
      )
      .mockResolvedValueOnce(
        jsonResponse({ accessToken: 'token-baru', user }, 200),
      )
      .mockResolvedValueOnce(
        fileResponse('attachment; filename="daydone-logbook-2026-11.pdf"'),
      );
    vi.stubGlobal('fetch', fetchMock);

    const name = await downloadMonthlyExport('2026-11', 'pdf');

    expect(name).toBe('daydone-logbook-2026-11.pdf');
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1][0]).toContain('/auth/refresh');
    expect(fetchMock.mock.calls[2][1].headers.Authorization).toBe(
      'Bearer token-baru',
    );
    expect(createObjectURL).toHaveBeenCalledTimes(1);
  });

  it('401 lalu refresh gagal: ApiError SESSION_EXPIRED, tanpa unduhan', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(jsonResponse({ message: 'x' }, 401))
        .mockResolvedValueOnce(jsonResponse({ message: 'x' }, 401)),
    );

    await expect(downloadMonthlyExport('2026-11', 'pdf')).rejects.toMatchObject({
      name: 'ApiError',
      statusCode: 401,
      code: 'SESSION_EXPIRED',
    });
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(clickSpy).not.toHaveBeenCalled();
  });

  it('400 JSON: ApiError berisi pesan server, tanpa unduhan', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(
          {
            statusCode: 400,
            error: 'Bad Request',
            message: ['month: Format month harus YYYY-MM'],
          },
          400,
        ),
      ),
    );

    const error = await downloadMonthlyExport('2026-13', 'pdf').catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.statusCode).toBe(400);
    expect(error.message).toContain('Format month harus YYYY-MM');
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('anchor dihapus & URL tetap dicabut walau click() melempar error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fileResponse(null)));
    clickSpy.mockImplementation(() => {
      throw new Error('click gagal');
    });

    await expect(downloadMonthlyExport('2026-11', 'pdf')).rejects.toThrow(
      'click gagal',
    );
    expect(document.querySelector('a[download]')).toBeNull();
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:daydone-test');
  });
});
