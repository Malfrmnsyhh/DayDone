import type { TagColor } from '../constants.js';

/** Ringkasan tag yang disematkan pada objek Log. */
export interface TagSummary {
  id: string;
  name: string;
  slug: string;
  color: TagColor;
}

/** Tag lengkap pada GET /tags. */
export interface TagItem extends TagSummary {
  keywords: string[];
  /** Jumlah logbook yang memakai tag ini. */
  logCount: number;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}
