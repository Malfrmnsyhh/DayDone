import type {
  ScheduleEvent,
  ScheduleEventStatus,
  TagColor,
  TagSummary,
} from "@daydone/shared";

export const SCHEDULE_EVENT_TAGS_INCLUDE = {
  orderBy: { tag: { name: 'asc' } },
  include: {
    tag: { select: { id: true, name: true, slug: true, color: true } },
  },
} as const;

export interface ScheduleEventEntityLike {
  id: string;
  userId?: string;
  title: string;
  description: string | null;
  location: string | null;
  startAt: Date;
  endAt: Date;
  timezone: string;
  allDay: boolean;
  status: string;
  reminderMinutes: number | null;
  createdAt: Date;
  updatedAt: Date;
  tags?: Array<{
    tag: { id: string; name: string; slug: string; color: string };
  }>;
}

const toTagSummaries = (event: ScheduleEventEntityLike): TagSummary[] => {
  return (event.tags ?? [])
    .map(({ tag }) => ({
      id: tag.id,
      name: tag.name,
      slug: tag.slug,
      color: tag.color as TagColor,
    }))
    .sort((a,b) => {
      const cmp = a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
      if (cmp !== 0) return cmp;
      const exact = a.name.localeCompare(b.name);
      return exact !== 0 ? exact : a.id.localeCompare(b.id);
    })
}

// memetakan entitas prisma scheduleEvent ke DTO response API. menghapus field internal, konversi seluruh data ke string ISO, dan mengurutkan daftar tag secara deterministik
export const toScheduleEventResponse = (
  event: ScheduleEventEntityLike,
): ScheduleEvent => {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    location: event.location,
    startAt: event.startAt.toISOString(),
    endAt: event.endAt.toISOString(),
    timezone: event.timezone,
    allDay: event.allDay,
    status: event.status as ScheduleEventStatus,
    reminderMinutes: event.reminderMinutes,
    tags: toTagSummaries(event),
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}