import { z } from 'zod';
import {
  CALENDAR_DAY_STATUS_TYPES,
  DEFAULT_INTERNSHIP_WORKDAYS,
  MAX_CALENDAR_INSTITUTION_LENGTH,
  MAX_CALENDAR_NOTE_LENGTH,
  MAX_CALENDAR_PERIOD_NAME_LENGTH,
  MAX_CALENDAR_STATUS_RANGE_DAYS,
} from '../types/calendar.types.js';

function diffIsoDaysForSchema(from: string, to: string): number {
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

const workdaysSchema = z
  .array(
    z
      .number({ error: 'Hari kerja harus berupa angka 0 sampai 6' })
      .int('Hari kerja harus berupa bilangan bulat 0 sampai 6')
      .min(0, 'Hari kerja minimal 0 (Minggu)')
      .max(6, 'Hari kerja maksimal 6 (Sabtu)'),
    { error: 'Hari kerja wajib berupa daftar angka' },
  )
  .min(1, 'Pilih minimal satu hari kerja')
  .max(7, 'Maksimal 7 hari kerja dalam seminggu')
  .refine((days) => new Set(days).size === days.length, {
    message: 'Hari kerja tidak boleh duplikat',
  })
  .transform((days) => [...days].sort((a, b) => a - b));

const nullableTrimmedText = (maxLength: number, maxMsg: string) =>
  z
    .string()
    .trim()
    .max(maxLength, maxMsg)
    .transform((val) => (val.length === 0 ? null : val))
    .nullable()
    .optional();

const targetLogCountSchema = z
  .number({ error: 'Target logbook harus berupa bilangan bulat positif' })
  .int('Target logbook harus berupa bilangan bulat positif')
  .positive('Target logbook harus lebih besar dari 0')
  .max(1000, 'Target logbook maksimal 1000')
  .nullable()
  .optional();

export const createInternshipPeriodSchema = z
  .object({
    name: z
      .string({ error: 'Nama periode wajib diisi' })
      .trim()
      .min(1, 'Nama periode wajib diisi')
      .max(
        MAX_CALENDAR_PERIOD_NAME_LENGTH,
        `Nama periode maksimal ${MAX_CALENDAR_PERIOD_NAME_LENGTH} karakter`,
      ),
    institution: nullableTrimmedText(
      MAX_CALENDAR_INSTITUTION_LENGTH,
      `Nama institusi maksimal ${MAX_CALENDAR_INSTITUTION_LENGTH} karakter`,
    ),
    startDate: z.iso.date({ error: 'Tanggal mulai harus berformat YYYY-MM-DD' }),
    endDate: z.iso.date({ error: 'Tanggal selesai harus berformat YYYY-MM-DD' }),
    workdays: workdaysSchema.default([...DEFAULT_INTERNSHIP_WORKDAYS]),
    targetLogCount: targetLogCountSchema,
    isActive: z.boolean().optional(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: 'Tanggal selesai tidak boleh sebelum tanggal mulai',
    path: ['endDate'],
  });

export const updateInternshipPeriodSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Nama periode wajib diisi')
      .max(
        MAX_CALENDAR_PERIOD_NAME_LENGTH,
        `Nama periode maksimal ${MAX_CALENDAR_PERIOD_NAME_LENGTH} karakter`,
      )
      .optional(),
    institution: nullableTrimmedText(
      MAX_CALENDAR_INSTITUTION_LENGTH,
      `Nama institusi maksimal ${MAX_CALENDAR_INSTITUTION_LENGTH} karakter`,
    ),
    startDate: z.iso
      .date({ error: 'Tanggal mulai harus berformat YYYY-MM-DD' })
      .optional(),
    endDate: z.iso
      .date({ error: 'Tanggal selesai harus berformat YYYY-MM-DD' })
      .optional(),
    workdays: workdaysSchema.optional(),
    targetLogCount: targetLogCountSchema,
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus diisi',
  })
  .refine(
    (data) => !data.startDate || !data.endDate || data.endDate >= data.startDate,
    {
      message: 'Tanggal selesai tidak boleh sebelum tanggal mulai',
      path: ['endDate'],
    },
  );

export const upsertCalendarDayStatusSchema = z.object({
  status: z.enum(CALENDAR_DAY_STATUS_TYPES, {
    error: 'Status tanggal tidak valid',
  }),
  note: nullableTrimmedText(
    MAX_CALENDAR_NOTE_LENGTH,
    `Catatan maksimal ${MAX_CALENDAR_NOTE_LENGTH} karakter`,
  ),
  periodId: z.uuid({ error: 'periodId harus berupa UUID valid' }).optional(),
});

export const listCalendarDayStatusesQuerySchema = z
  .object({
    from: z.iso.date({ error: 'Parameter from harus berformat YYYY-MM-DD' }),
    to: z.iso.date({ error: 'Parameter to harus berformat YYYY-MM-DD' }),
  })
  .refine((q) => q.from <= q.to, {
    message: 'Tanggal from harus lebih kecil atau sama dengan to',
    path: ['from'],
  })
  .refine((q) => diffIsoDaysForSchema(q.from, q.to) + 1 <= MAX_CALENDAR_STATUS_RANGE_DAYS, {
    message: `Rentang tanggal maksimal ${MAX_CALENDAR_STATUS_RANGE_DAYS} hari`,
    path: ['to'],
  });

export const calendarOverviewQuerySchema = z.object({
  month: z
    .string({ error: 'Parameter month wajib diisi' })
    .regex(
      /^\d{4}-(?:0[1-9]|1[0-2])$/,
      'Format month harus YYYY-MM (contoh: 2026-11)',
    ),
  today: z.iso
    .date({ error: 'Parameter today harus berformat YYYY-MM-DD' })
    .optional(),
});

export type CreateInternshipPeriodDto = z.infer<
  typeof createInternshipPeriodSchema
>;
export type UpdateInternshipPeriodDto = z.infer<
  typeof updateInternshipPeriodSchema
>;
export type UpsertCalendarDayStatusDto = z.infer<
  typeof upsertCalendarDayStatusSchema
>;
export type ListCalendarDayStatusesQuery = z.infer<
  typeof listCalendarDayStatusesQuerySchema
>;
export type CalendarOverviewQuery = z.infer<typeof calendarOverviewQuerySchema>;
