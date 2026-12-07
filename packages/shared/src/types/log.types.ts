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

export interface LogStats {
  month: string; // YYYY-MM
  totalThisMonth: number;
  totalAllTime: number;
  loggedDates: string[]; // ['YYYY-MM-DD', ...]
}


