import { z } from 'zod';
import { isValidLocalDateString } from './date.js';

export const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;
export type PageSize = (typeof PAGE_SIZE_OPTIONS)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 10;

/** Batas maksimal panjang query `search` sesuai `listLogsQuerySchema` API. */
export const MAX_LOG_SEARCH_LENGTH = 100;

const uuidSchema = z.uuid();

export type PaginationItem = number | 'ellipsis';

/**
 * Mengurai parameter `search` dari URL: pangkas spasi, buang kosong, dan batasi
 * maksimal 100 karakter agar tidak ditolak validasi API.
 */
export function parseSearchParam(raw: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const capped = trimmed.slice(0, MAX_LOG_SEARCH_LENGTH).trimEnd();
  return capped || undefined;
}

/**
 * Mengurai parameter `tagId` dari URL: hanya menerima UUID valid sesuai API.
 * Nilai bukan UUID dibuang dengan aman.
 */
export function parseTagIdParam(raw: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  return uuidSchema.safeParse(trimmed).success ? trimmed : undefined;
}

/**
 * Mengurai parameter `page` dari URL dengan aman (integer >= 1, fallback 1).
 */
export function parsePageParam(raw: string | null): number {
  if (!raw || !/^\d+$/.test(raw.trim())) return 1;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : 1;
}

/**
 * Mengurai parameter `limit` dari URL; hanya menerima 10, 25, atau 50 (fallback 10).
 */
export function parseLimitParam(raw: string | null): PageSize {
  if (!raw || !/^\d+$/.test(raw.trim())) return DEFAULT_PAGE_SIZE;
  const parsed = Number.parseInt(raw.trim(), 10);
  return PAGE_SIZE_OPTIONS.includes(parsed as PageSize)
    ? (parsed as PageSize)
    : DEFAULT_PAGE_SIZE;
}

/**
 * Menormalisasi parameter rentang tanggal `from` dan `to` dari URL.
 * Nilai tidak valid dibuang aman; bila `from > to`, `to` diselaraskan ke `from`.
 */
export function normalizeDateRangeParams(
  fromRaw: string | null,
  toRaw: string | null,
): { from?: string; to?: string } {
  const validFrom =
    fromRaw && isValidLocalDateString(fromRaw) ? fromRaw : undefined;
  const validTo = toRaw && isValidLocalDateString(toRaw) ? toRaw : undefined;

  if (validFrom && validTo && validFrom > validTo) {
    return { from: validFrom, to: validFrom };
  }

  return { from: validFrom, to: validTo };
}

/**
 * Membangun daftar nomor halaman dengan ellipsis yang ringkas dan konsisten.
 * Contoh: (5, 10) -> [1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]
 * Celah 1 halaman tidak dijadikan ellipsis (langsung menampilkan angkanya).
 */
export function buildPaginationItems(
  currentPage: number,
  totalPages: number,
): PaginationItem[] {
  if (totalPages <= 1) return totalPages === 1 ? [1] : [];

  const safeCurrent = Math.min(Math.max(1, currentPage), totalPages);
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const items: PaginationItem[] = [1];
  const windowStart = Math.max(2, safeCurrent - 1);
  const windowEnd = Math.min(totalPages - 1, safeCurrent + 1);

  if (windowStart > 3) {
    items.push('ellipsis');
  } else if (windowStart === 3) {
    items.push(2);
  }

  for (let page = windowStart; page <= windowEnd; page++) {
    items.push(page);
  }

  if (windowEnd < totalPages - 2) {
    items.push('ellipsis');
  } else if (windowEnd === totalPages - 2) {
    items.push(totalPages - 1);
  }

  items.push(totalPages);
  return items;
}

/**
 * Memformat konteks hasil daftar logbook dalam bahasa Indonesia.
 * Contoh: "Menampilkan 1–10 dari 82 catatan"
 */
export function formatResultRange(
  page: number,
  limit: number,
  total: number,
  visibleCount: number,
): string {
  if (total <= 0 || visibleCount <= 0) {
    return 'Menampilkan 0 catatan';
  }
  const start = (page - 1) * limit + 1;
  const end = Math.min(start + visibleCount - 1, total);
  return `Menampilkan ${start}–${end} dari ${total} catatan`;
}

/**
 * Merapikan cuplikan deskripsi logbook dari API agar tidak terpotong di tengah kata
 * dan nyaman dipindai pada kartu daftar (teks murni, tanpa HTML).
 */
export function formatSnippetForCard(
  snippet: string,
  maxChars = 170,
): string {
  const normalized = snippet
    .replace(/\r\n?/g, '\n')
    .replace(/\n{2,}/g, ' · ')
    .replace(/\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!normalized) return '';

  const endsWithApiEllipsis = normalized.endsWith('…') || normalized.endsWith('...');
  const rawBody = endsWithApiEllipsis
    ? normalized.replace(/(?:…|\.\.\.)$/, '').trimEnd()
    : normalized;

  if (rawBody.length > maxChars) {
    return trimToWordBoundary(rawBody.slice(0, maxChars)) + '…';
  }

  // API memotong tepat 200 karakter sehingga sering memotong di tengah kata.
  // Bila diakhiri huruf/angka tanpa tanda baca kalimat, rapikan mundur ke batas kata terakhir.
  if (endsWithApiEllipsis && rawBody.length >= 60 && /[A-Za-z0-9]$/.test(rawBody)) {
    const cleaned = trimToWordBoundary(rawBody);
    return `${cleaned}…`;
  }

  return endsWithApiEllipsis ? `${rawBody}…` : rawBody;
}

function trimToWordBoundary(text: string): string {
  const lastSpace = text.lastIndexOf(' ');
  if (lastSpace >= Math.floor(text.length * 0.6)) {
    const cut = text.slice(0, lastSpace).replace(/[\s,;:\-–—]+$/, '');
    if (cut.length > 0) return cut;
  }
  return text.replace(/[\s,;:\-–—]+$/, '');
}
