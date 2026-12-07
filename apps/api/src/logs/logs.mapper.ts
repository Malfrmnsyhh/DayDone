import type { TagColor, TagSummary } from '@daydone/shared';
import { fromDbDate } from '../common/date.js';

/** `include` Prisma untuk tag logbook, urut nama agar respons deterministik. */
export const LOG_TAGS_INCLUDE = {
  orderBy: { tag: { name: 'asc' } },
  include: {
    tag: { select: { id: true, name: true, slug: true, color: true } },
  },
} as const;

export interface AttachmentResponse {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width?: number | null;
  height?: number | null;
  position: number;
  url: string | null;
  urlExpiresAt?: string | null;
}

export interface LogResponse {
  id: string;
  date: string;
  description: string;
  attachments: AttachmentResponse[];
  tags: TagSummary[];
  createdAt: string;
  updatedAt: string;
}

export interface LogListItemResponse extends LogResponse {
  attachmentCount: number;
  /** Cuplikan deskripsi (maks. 200 karakter) untuk kartu daftar. */
  descriptionSnippet: string;
  /** URL bertanda tangan lampiran pertama; null bila tidak ada / Drive perlu dihubungkan ulang. */
  firstAttachmentThumbnailUrl: string | null;
}

export const DESCRIPTION_SNIPPET_MAX_LENGTH = 200;

export function toDescriptionSnippet(description: string): string {
  const text = description.trim();
  return text.length > DESCRIPTION_SNIPPET_MAX_LENGTH
    ? `${text.slice(0, DESCRIPTION_SNIPPET_MAX_LENGTH).trimEnd()}…`
    : text;
}

export interface PaginatedLogsResponse {
  data: LogListItemResponse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface LogEntityLike {
  id: string;
  userId?: string;
  date: Date;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  attachments?: Array<{
    id: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    width: number | null;
    height: number | null;
    position: number;
  }>;
  tags?: Array<{
    tag: { id: string; name: string; slug: string; color: string };
  }>;
  _count?: {
    attachments?: number;
  };
}

function toTagSummaries(log: LogEntityLike): TagSummary[] {
  return (log.tags ?? []).map(({ tag }) => ({
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
    color: tag.color as TagColor,
  }));
}

export type UrlBuilder = (
  attachmentId: string,
) => { url: string; urlExpiresAt: string } | null;

/**
 * Memetakan entitas Prisma LogEntry ke format objek Log detail di API spec.
 * - Mengonversi tanggal ke format string "YYYY-MM-DD"
 * - Mengonversi timestamp ke ISO 8601 UTC string
 * - Menghapus field sensitif/internal (userId)
 * - Menyertakan url dan urlExpiresAt bertanda tangan via buildUrl bila tersedia
 */
export function toLogResponse(
  log: LogEntityLike,
  buildUrl?: UrlBuilder,
): LogResponse {
  return {
    id: log.id,
    date: fromDbDate(log.date),
    description: log.description,
    attachments: (log.attachments ?? []).map((att) => {
      const urlInfo = buildUrl ? buildUrl(att.id) : null;
      return {
        id: att.id,
        fileName: att.fileName,
        mimeType: att.mimeType,
        sizeBytes: att.sizeBytes,
        width: att.width,
        height: att.height,
        position: att.position,
        url: urlInfo?.url ?? null,
        urlExpiresAt: urlInfo?.urlExpiresAt ?? null,
      };
    }),
    tags: toTagSummaries(log),
    createdAt: log.createdAt.toISOString(),
    updatedAt: log.updatedAt.toISOString(),
  };
}

/**
 * Memetakan entitas Prisma LogEntry ke format daftar Log (disertai attachmentCount).
 * Hanya lampiran pertama (thumbnail) yang menyertakan url dan urlExpiresAt, sisanya null.
 */
export function toLogListItemResponse(
  log: LogEntityLike,
  buildUrl?: UrlBuilder,
): LogListItemResponse {
  const attachmentCount =
    log._count?.attachments ?? log.attachments?.length ?? 0;

  const attachments = (log.attachments ?? []).map((att, index) => {
    const urlInfo = index === 0 && buildUrl ? buildUrl(att.id) : null;
    return {
      id: att.id,
      fileName: att.fileName,
      mimeType: att.mimeType,
      sizeBytes: att.sizeBytes,
      width: att.width,
      height: att.height,
      position: att.position,
      url: urlInfo?.url ?? null,
      urlExpiresAt: urlInfo?.urlExpiresAt ?? null,
    };
  });

  return {
    id: log.id,
    date: fromDbDate(log.date),
    description: log.description,
    descriptionSnippet: toDescriptionSnippet(log.description),
    attachments,
    attachmentCount,
    firstAttachmentThumbnailUrl: attachments[0]?.url ?? null,
    tags: toTagSummaries(log),
    createdAt: log.createdAt.toISOString(),
    updatedAt: log.updatedAt.toISOString(),
  };
}
