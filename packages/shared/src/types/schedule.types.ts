import type { TagSummary } from "./tag.types.js";

export const SCHEDULE_EVENT_STATUSES = [
    'SCHEDULED',
    'DONE',
    'CANCELED'
] as const;

export type ScheduleEventStatus = (typeof SCHEDULE_EVENT_STATUSES)[number];

export const DEFAULT_SCHEDULE_TIMEZONE = 'Asia/Jakarta';
export const MAX_SCHEDULE_TITLE_LENGTH = 120;
export const MAX_SCHEDULE_DESCRIPTION_LENGTH = 2000;
export const MAX_SCHEDULE_LOCATION_LENGTH = 200;
export const MAX_SCHEDULE_TAGS_PER_EVENT = 10;
export const MAX_SCHEDULE_DURATION_DAYS = 31;
export const MAX_SCHEDULE_DURATION_MS = MAX_SCHEDULE_DURATION_DAYS * 86_400_000;
export const MAX_SCHEDULE_QUERY_RANGE_DAYS = 62;
export const MAX_SCHEDULE_QUERY_RANGE_MS =
  MAX_SCHEDULE_QUERY_RANGE_DAYS * 86_400_000;
export const MIN_SCHEDULE_REMINDER_MINUTES = 0;
export const MAX_SCHEDULE_REMINDER_MINUTES = 10_080; 

export interface ScheduleEvent {
    id: string;
    title: string;
    description: string | null;
    location: string | null;
    startAt: string;
    endAt: string;
    timezone: string;
    allDay: boolean;
    status: ScheduleEventStatus;
    reminderMinutes: number | null;
    tags: TagSummary[];
    createdAt: string;
    updatedAt: string;
}