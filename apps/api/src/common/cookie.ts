import type { ConfigService } from '@nestjs/config';
import type { CookieOptions } from 'express';

/** Nama cookie refresh token sesi web. */
export const REFRESH_COOKIE_NAME = 'daydone_rt';

/**
 * Path cookie refresh token dibatasi ke endpoint auth saja supaya cookie
 * tidak ikut terkirim pada setiap request API lain.
 */
export const REFRESH_COOKIE_PATH = '/api/v1/auth';

export type CookieSameSite = 'lax' | 'strict' | 'none';

export interface CookieConfig {
  sameSite: CookieSameSite;
  secure: boolean;
}

/**
 * Membaca konfigurasi cookie dari environment tervalidasi.
 *
 * `COOKIE_SAMESITE=none` dipakai saat web dan API berada di site yang berbeda
 * (misal web di Vercel, API di Render). Nilai `none` mewajibkan `secure=true`,
 * dan aturan itu sudah dijaga di `env.schema.ts`.
 */
export function readCookieConfig(configService: ConfigService): CookieConfig {
  return {
    sameSite: configService.get<CookieSameSite>('COOKIE_SAMESITE', 'lax'),
    secure: configService.get<boolean>('COOKIE_SECURE', true),
  };
}

/**
 * Atribut cookie yang wajib sama antara saat memasang dan saat menghapus.
 *
 * Browser menganggap cookie dengan `path`, `sameSite`, atau `secure` berbeda
 * sebagai cookie yang berbeda. Bila `clearCookie` memakai atribut yang tidak
 * identik dengan `cookie`, cookie lama tertinggal di browser dan sesi yang
 * sudah dicabut tetap terkirim ke server.
 */
function getSharedAttributes({ sameSite, secure }: CookieConfig): CookieOptions {
  return {
    httpOnly: true,
    secure,
    sameSite,
    path: REFRESH_COOKIE_PATH,
  };
}

/** Opsi untuk memasang cookie refresh token. */
export function getRefreshCookieOptions(
  config: CookieConfig,
  ttlDays: number,
): CookieOptions {
  return {
    ...getSharedAttributes(config),
    maxAge: ttlDays * 24 * 60 * 60 * 1000,
  };
}

/** Opsi untuk menghapus cookie refresh token (tanpa `maxAge`). */
export function getClearRefreshCookieOptions(
  config: CookieConfig,
): CookieOptions {
  return getSharedAttributes(config);
}
