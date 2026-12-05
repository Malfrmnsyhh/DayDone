import type { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import {
  getClearRefreshCookieOptions,
  getRefreshCookieOptions,
  readCookieConfig,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
  type CookieConfig,
} from './cookie.js';

const crossSite: CookieConfig = { sameSite: 'none', secure: true };
const sameSite: CookieConfig = { sameSite: 'lax', secure: false };

describe('cookie helper refresh token', () => {
  it('memakai nama dan path cookie yang konsisten', () => {
    expect(REFRESH_COOKIE_NAME).toBe('daydone_rt');
    expect(REFRESH_COOKIE_PATH).toBe('/api/v1/auth');
  });

  it('menerjemahkan maxAge dari jumlah hari TTL', () => {
    const options = getRefreshCookieOptions(crossSite, 30);

    expect(options.maxAge).toBe(30 * 24 * 60 * 60 * 1000);
  });

  it('meneruskan sameSite dan secure untuk skenario lintas situs', () => {
    const options = getRefreshCookieOptions(crossSite, 7);

    expect(options).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/api/v1/auth',
    });
  });

  it('opsi clear identik dengan opsi set kecuali maxAge', () => {
    // Browser menganggap cookie dengan atribut berbeda sebagai cookie lain,
    // sehingga clearCookie harus memakai atribut yang persis sama.
    const { maxAge, ...setOptions } = getRefreshCookieOptions(crossSite, 30);
    const clearOptions = getClearRefreshCookieOptions(crossSite);

    expect(maxAge).toBeDefined();
    expect(clearOptions).toEqual(setOptions);
    expect(clearOptions.maxAge).toBeUndefined();
  });

  it('tetap konsisten pada konfigurasi same-site non-secure (dev lokal)', () => {
    const { maxAge: _maxAge, ...setOptions } = getRefreshCookieOptions(
      sameSite,
      1,
    );

    expect(setOptions).toEqual(getClearRefreshCookieOptions(sameSite));
    expect(setOptions.secure).toBe(false);
    expect(setOptions.sameSite).toBe('lax');
  });

  it('membaca konfigurasi dari ConfigService', () => {
    const fakeConfigService = {
      get: (key: string, fallback: unknown) => {
        if (key === 'COOKIE_SAMESITE') return 'none';
        if (key === 'COOKIE_SECURE') return true;
        return fallback;
      },
    } as unknown as ConfigService;

    expect(readCookieConfig(fakeConfigService)).toEqual({
      sameSite: 'none',
      secure: true,
    });
  });

  it('jatuh ke default lax + secure bila env tidak terbaca', () => {
    const emptyConfigService = {
      get: (_key: string, fallback: unknown) => fallback,
    } as unknown as ConfigService;

    expect(readCookieConfig(emptyConfigService)).toEqual({
      sameSite: 'lax',
      secure: true,
    });
  });
});
