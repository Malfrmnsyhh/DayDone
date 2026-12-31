import type { TagColor } from '../constants.js';
import type { Attachment } from './attachment.types.js';
import type { TagSummary } from './tag.types.js';

export interface Log {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  attachments: Attachment[];
  attachmentCount: number;
  tags: TagSummary[];
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

export interface LogListItem {
  id: string;
  date: string; // YYYY-MM-DD
  descriptionSnippet: string;
  attachmentCount: number;
  firstAttachmentThumbnailUrl: string | null;
  tags: TagSummary[];
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

/** Ringkasan pemakaian satu tag pada logbook bulan terpilih. */
export interface LogTagDistributionItem {
  tagId: string;
  name: string;
  slug: string;
  color: TagColor;
  /** Jumlah logbook berbeda pada bulan terpilih yang memakai tag ini. */
  logCount: number;
}

export interface LogStats {
  month: string; // YYYY-MM
  totalThisMonth: number;
  totalAllTime: number;
  loggedDates: string[]; // ['YYYY-MM-DD', ...]
  /** Distribusi tag pada bulan terpilih (urut logCount menurun, lalu nama menaik). */
  tagDistribution?: LogTagDistributionItem[];
  /** Jumlah logbook berbeda pada bulan terpilih yang memiliki minimal 1 tag. */
  taggedLogCount?: number;
  /** Jumlah logbook pada bulan terpilih yang tidak memiliki tag. */
  untaggedLogCount?: number;
}


