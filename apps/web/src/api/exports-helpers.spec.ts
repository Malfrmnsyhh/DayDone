import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getExportTimeZone,
  parseContentDispositionFileName,
} from './exports.js';

describe('parseContentDispositionFileName', () => {
  it('membaca filename berkutip, tanpa kutip, dan filename* UTF-8', () => {
    expect(
      parseContentDispositionFileName('attachment; filename="a-2026-11.pdf"'),
    ).toBe('a-2026-11.pdf');
    expect(parseContentDispositionFileName('attachment; filename=b.docx')).toBe(
      'b.docx',
    );
    expect(
      parseContentDispositionFileName(
        "attachment; filename=\"fallback.pdf\"; filename*=UTF-8''rekap%20nov.pdf",
      ),
    ).toBe('rekap nov.pdf');
  });

  it('null untuk header kosong atau tanpa nama', () => {
    expect(parseContentDispositionFileName(null)).toBeNull();
    expect(parseContentDispositionFileName('')).toBeNull();
    expect(parseContentDispositionFileName('attachment')).toBeNull();
  });

  it('membuang komponen path (anti path traversal)', () => {
    expect(
      parseContentDispositionFileName('attachment; filename="../../evil.pdf"'),
    ).toBe('evil.pdf');
    expect(
      parseContentDispositionFileName('attachment; filename="..\\x\\y.pdf"'),
    ).toBe('y.pdf');
    expect(
      parseContentDispositionFileName('attachment; filename=".."'),
    ).toBeNull();
  });
});

describe('getExportTimeZone', () => {
  afterEach(() => vi.restoreAllMocks());

  it('mengembalikan zona waktu perangkat', () => {
    expect(getExportTimeZone()).toBe(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
  });

  it('fallback ke Asia/Jakarta bila Intl tidak melaporkan zona', () => {
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(
      () => ({ resolvedOptions: () => ({ timeZone: undefined }) }) as never,
    );
    expect(getExportTimeZone()).toBe('Asia/Jakarta');
  });

  it('fallback ke Asia/Jakarta bila Intl melempar error', () => {
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => {
      throw new Error('Intl rusak');
    });
    expect(getExportTimeZone()).toBe('Asia/Jakarta');
  });
});
