import { maxLength, z } from "zod";
import {
    DEFAULT_SCHEDULE_TIMEZONE,
    MAX_SCHEDULE_DESCRIPTION_LENGTH,
    MAX_SCHEDULE_DURATION_DAYS,
    MAX_SCHEDULE_DURATION_MS,
    MAX_SCHEDULE_LOCATION_LENGTH,
    MAX_SCHEDULE_QUERY_RANGE_DAYS,
    MAX_SCHEDULE_QUERY_RANGE_MS,
    MAX_SCHEDULE_REMINDER_MINUTES,
    MAX_SCHEDULE_TAGS_PER_EVENT,
    MAX_SCHEDULE_TITLE_LENGTH,
    MIN_SCHEDULE_REMINDER_MINUTES,
    SCHEDULE_EVENT_STATUSES,
} from '../types/schedule.types.js'
import { MAX_DESCRIPTION_LENGTH } from "../constants.js";

const isValidScheduleIanaTimeZone = (value: string): boolean => {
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

const isoDatetimeWithOffsetSchema = (label: string) =>
    z.iso.datetime({
        offset: true,
        error: `${label} harus berupa ISO 8601 datetime dengan offset/timezone yang jelas`,
    });

const nullableTrimmedText = (maxLength: number, maxMsg: string) => 
    z
        .string()
        .trim()
        .max(maxLength, maxMsg)
        .transform((val) => (val.length === 0 ? null : val))
        .nullable()
        .optional();

const scheduleTimezoneSchema = z
    .string()
    .trim()
    .max(64, 'zona waktu maksimal 64 karakter')
    .refine(
        isValidScheduleIanaTimeZone,
        'zona waktu harus berupa nama IANA valid (contoh: Asia/Jakarta)',
    );

const scheduleTagIdsSchema = z
    .array(z.uuid({ error: 'Setiap tagId harus berupa UUID valid' }))
    .max(
        MAX_SCHEDULE_TAGS_PER_EVENT,
        `Maksimal ${MAX_SCHEDULE_TAGS_PER_EVENT} tag per jadwal`,
    )
    .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Daftar tag tidak boleh mengandung duplikat',
    });

const reminderMinutesSchema = z
    .number({ error: 'Pengingat harus berupa bilangan bulat dalam menit' })
    .int('Pengingat harus berupa bilangan bulan dalam menit')
    .min(
        MIN_SCHEDULE_REMINDER_MINUTES,
        `Pengingat minimal ${MIN_SCHEDULE_REMINDER_MINUTES} menit`,
    )
    .max(
        MAX_SCHEDULE_REMINDER_MINUTES,
        `Pengingat maksimal ${MAX_SCHEDULE_REMINDER_MINUTES} menit (7 hari)`,
    )
    .nullable()
    .optional();

export const createScheduleEventSchema = z
    .object({
        title: z
            .string({ error: 'Judul jadwal wajib diisi' })
            .trim()
            .min(1, 'Judul jadwal wajib diisi')
            .max(
                MAX_SCHEDULE_TITLE_LENGTH,
                `Judul jadwal maksimal ${MAX_SCHEDULE_TITLE_LENGTH} karakter`,
            ),
            description: nullableTrimmedText(
                MAX_SCHEDULE_DESCRIPTION_LENGTH,
                `Deskripsi maksimal ${MAX_SCHEDULE_DESCRIPTION_LENGTH} karakter`,
            ),
            localtion: nullableTrimmedText (
                MAX_SCHEDULE_LOCATION_LENGTH,
                `Lokasi maksimal ${MAX_SCHEDULE_LOCATION_LENGTH} karakter`
            ),
            startAt: isoDatetimeWithOffsetSchema('startAt'),
            endAt: isoDatetimeWithOffsetSchema('endAt'),
            timezone: scheduleTimezoneSchema.default(DEFAULT_SCHEDULE_TIMEZONE),
            tagIds: scheduleTagIdsSchema.default([]),
            reminderMinutes: reminderMinutesSchema,
    })
    .refine(
        (data) =>
            Date.parse(data.endAt) - Date.parse(data.startAt) <=
            MAX_SCHEDULE_DURATION_MS,
        {
            message: `Durasi atau jadwal maksimal ${MAX_SCHEDULE_DURATION_DAYS} hari`,
            path: ['endAt'],
        },
    );

export const updateScheduleEventSchema = z
    .object({
        title: z
            .string()
            .trim()
            .min(1, 'Judul jadwal wajib diisi')
            .max(
                MAX_SCHEDULE_TITLE_LENGTH,
                `Judul jadwal maksimal ${MAX_SCHEDULE_TITLE_LENGTH} karakter`,
            ),
            localtion: nullableTrimmedText(
                MAX_SCHEDULE_LOCATION_LENGTH,
                `Lokasi maksimal ${MAX_SCHEDULE_LOCATION_LENGTH} karakter`,
            ),
            startAt: isoDatetimeWithOffsetSchema('startAt').optional(),
            endAt: isoDatetimeWithOffsetSchema('endAt').optional(),
            timezone: scheduleTimezoneSchema.optional(),
            allDay: z.boolean().optional(),
            tagIds: scheduleTagIdsSchema.optional(),
            reminderMinutes: reminderMinutesSchema,
    })
    .refine(
        (data) =>
            !data.startAt ||
            !data.endAt ||
            Date.parse(data.endAt) > Date.parse(data.startAt),
            {
                message: 'Waktu selesai (endAt) harus setelahh waktu dimulai (startAt)',
                path: ['endAt'],
            },
    )
    .refine(
        (data) => 
            !data.startAt ||
            !data.endAt ||
            Date.parse(data.endAt) - Date.parse(data.startAt) <=
                MAX_SCHEDULE_DURATION_MS,
        {
            message: `Durasi satu jadwal maksimal ${MAX_SCHEDULE_DURATION_DAYS} hari`,
            path: ['endAt'],
        },
    );

export const updateScheduleEventStatusSchema = z.object({
    status: z.enum(SCHEDULE_EVENT_STATUSES, {
        error: 'Status jadwal harus salah satu dari SCHEDULED, DONE, atau CANCELED',
    })
});

export const listScheduleEventsQuerySchema = z
    .object({
        from: isoDatetimeWithOffsetSchema('Parameter from'),
        to: isoDatetimeWithOffsetSchema('Parameter to'),
        status: z
            .enum(SCHEDULE_EVENT_STATUSES, {
                error: 'Filter status tidak aktif'
            })
            .optional(),
        tagId: z.uuid({ error: 'tagId harus berupa UUID valid' }).optional(),
    })
    .refine((q) => Date.parse(q.from) < Date.parse(q.to), {
        message: 'Parameter from harus lebih awal dari to',
        path: ['from']
    })
    .refine(
        (q) => Date.parse(q.to) - Date.parse(q.from) <= MAX_SCHEDULE_QUERY_RANGE_MS,
        {
            message: `Rentang query maksimal ${MAX_SCHEDULE_QUERY_RANGE_DAYS} hari`,
            path: ['to']
        },
    );

export type CreateScheduleEventDto = z.infer<typeof createScheduleEventSchema>;
export type UpdateScheduleEventDto = z.infer<typeof updateScheduleEventSchema>;
export type UpdateScheduleEventStatusDto = z.infer<
  typeof updateScheduleEventStatusSchema
>;
export type ListScheduleEventsQuery = z.infer<
  typeof listScheduleEventsQuerySchema
>;

