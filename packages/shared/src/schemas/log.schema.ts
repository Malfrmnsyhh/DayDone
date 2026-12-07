import { z } from 'zod';
import {
  DEFAULT_EXPORT_TIMEZONE,
  EXPORT_FORMATS,
  MAX_DESCRIPTION_LENGTH,
  MAX_TAGS_PER_LOG,
  MIN_DESCRIPTION_LENGTH,
} from '../constants.js';

/** ID tag unik (duplikat dibuang), maksimal MAX_TAGS_PER_LOG. */
const tagIdsSchema = z
  .array(z.uuid({ error: 'ID tag tidak valid' }))
  .max(MAX_TAGS_PER_LOG, `Maksimal ${MAX_TAGS_PER_LOG} tag per logbook`)
  .transform((ids) => [...new Set(ids)]);

/**
 * Menghitung tanggal batas maksimal yang diizinkan (tanggal UTC server + 1 hari).
 * Dihitung dinamis setiap kali validasi berjalan untuk toleransi perbedaan zona waktu.
 */
export function getMaxAllowedDate(): string {
  const now = new Date();
  const maxDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );
  return maxDate.toISOString().slice(0, 10);
}

export const createLogSchema = z
  .object({
    date: z.iso.date(),
    description: z
      .string()
      .trim()
      .min(MIN_DESCRIPTION_LENGTH, 'Deskripsi wajib diisi')
      .max(
        MAX_DESCRIPTION_LENGTH,
        `Deskripsi maksimal ${MAX_DESCRIPTION_LENGTH} karakter`,
      ),
    /** Tidak dikirim = auto-tag dari deskripsi; `[]` = tanpa tag. */
    tagIds: tagIdsSchema.optional(),
  })
  .refine((data) => data.date <= getMaxAllowedDate(), {
    message: 'Tanggal tidak boleh lebih dari 1 hari setelah tanggal server',
    path: ['date'],
  });

export const updateLogSchema = z
  .object({
    date: z.iso.date().optional(),
    description: z
      .string()
      .trim()
      .min(MIN_DESCRIPTION_LENGTH, 'Deskripsi wajib diisi')
      .max(
        MAX_DESCRIPTION_LENGTH,
        `Deskripsi maksimal ${MAX_DESCRIPTION_LENGTH} karakter`,
      )
      .optional(),
    /** Ganti seluruh tag; `[]` mengosongkan tag. */
    tagIds: tagIdsSchema.optional(),
    /** Hitung ulang tag dari deskripsi (tidak boleh bersama `tagIds` berisi). */
    autoTag: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus diisi',
  })
  .refine((data) => !(data.autoTag === true && (data.tagIds?.length ?? 0) > 0), {
    message: 'autoTag tidak boleh digabung dengan tagIds yang berisi',
    path: ['autoTag'],
  })
  .refine((data) => !data.date || data.date <= getMaxAllowedDate(), {
    message: 'Tanggal tidak boleh lebih dari 1 hari setelah tanggal server',
    path: ['date'],
  });

export const listLogsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1, 'Halaman minimal 1').default(1),
    limit: z.coerce
      .number()
      .int()
      .min(1, 'Limit minimal 1')
      .max(100, 'Limit maksimal 100')
      .default(20),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    search: z
      .string()
      .trim()
      .min(1, 'Pencarian minimal 1 karakter')
      .max(100, 'Pencarian maksimal 100 karakter')
      .optional(),
    tagId: z.uuid({ error: 'tagId harus berupa UUID' }).optional(),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    message: 'Tanggal from harus lebih kecil atau sama dengan to',
    path: ['from'],
  });

export const dateParamSchema = z.object({
  date: z.iso.date(),
});

const monthStringSchema = z
  .string({
    error: 'Parameter month wajib diisi',
  })
  .regex(
    /^\d{4}-(?:0[1-9]|1[0-2])$/,
    'Format month harus YYYY-MM (contoh: 2026-11)',
  );

export const logStatsQuerySchema = z.object({
  month: monthStringSchema,
});

function isValidIanaTimeZone(value: string): boolean {
  // Regex menolak offset ("+07:00") yang diterima Intl pada Node baru.
  if (!/^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)*$/.test(value)) {
    return false;
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const exportLogsQuerySchema = z.object({
  month: monthStringSchema,
  format: z.enum(EXPORT_FORMATS, {
    error: 'Parameter format wajib diisi: pdf atau docx',
  }),
  tz: z
    .string()
    .max(64, 'Zona waktu maksimal 64 karakter')
    .refine(isValidIanaTimeZone, 'Zona waktu harus berupa nama IANA valid')
    .default(DEFAULT_EXPORT_TIMEZONE),
});

export type CreateLogDto = z.infer<typeof createLogSchema>;
export type UpdateLogDto = z.infer<typeof updateLogSchema>;
export type ListLogsQuery = z.infer<typeof listLogsQuerySchema>;
export type DateParam = z.infer<typeof dateParamSchema>;
export type LogStatsQuery = z.infer<typeof logStatsQuerySchema>;
export type ExportLogsQuery = z.infer<typeof exportLogsQuerySchema>;


