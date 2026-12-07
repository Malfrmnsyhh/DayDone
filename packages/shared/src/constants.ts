/**
 * Konstanta bersama untuk DayDone (API, Web, Mobile).
 */

export const MAX_ATTACHMENTS = 5;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per file
export const MIN_DESCRIPTION_LENGTH = 1;
export const MAX_DESCRIPTION_LENGTH = 5000;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

export const CSRF_HEADER_NAME = 'X-Requested-With';
export const CSRF_HEADER_VALUE = 'daydone-web';
export const REFRESH_COOKIE_NAME = 'daydone_rt';

export const SIGNED_URL_TTL_SECONDS = 5 * 60; // 5 menit

/** Warna pastel tag (token FigCraft bento); divalidasi Zod, bukan enum DB. */
export const TAG_COLORS = [
  'periwinkle',
  'amber',
  'sky',
  'lilac',
  'emerald',
] as const;
export type TagColor = (typeof TAG_COLORS)[number];
export const MAX_TAGS_PER_USER = 30;
export const MAX_TAGS_PER_LOG = 5;
export const MAX_TAG_NAME_LENGTH = 30;
export const MAX_KEYWORDS_PER_TAG = 15;
export const MAX_TAG_KEYWORD_LENGTH = 40;

export const EXPORT_FORMATS = ['pdf', 'docx'] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];
export const DEFAULT_EXPORT_TIMEZONE = 'Asia/Jakarta';
export const EXPORT_CONTENT_TYPES: Record<ExportFormat, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

