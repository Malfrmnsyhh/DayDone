import type {
  CalendarDayStatus,
  CalendarDayStatusType,
  InternshipPeriod,
} from '@daydone/shared';
import { fromDbDate } from '../common/date.js';

export interface InternshipPeriodEntityLike {
  id: string;
  name: string;
  institution: string | null;
  startDate: Date;
  endDate: Date;
  workdays: number[];
  targetLogCount: number | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CalendarDayStatusEntityLike {
  id: string;
  periodId: string;
  date: Date;
  status: string;
  note: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toInternshipPeriodDto(
  entity: InternshipPeriodEntityLike,
): InternshipPeriod {
  return {
    id: entity.id,
    name: entity.name,
    institution: entity.institution,
    startDate: fromDbDate(entity.startDate),
    endDate: fromDbDate(entity.endDate),
    workdays: [...entity.workdays].sort((a, b) => a - b),
    targetLogCount: entity.targetLogCount,
    isActive: entity.isActive,
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  };
}

export function toCalendarDayStatusDto(
  entity: CalendarDayStatusEntityLike,
): CalendarDayStatus {
  return {
    id: entity.id,
    periodId: entity.periodId,
    date: fromDbDate(entity.date),
    status: entity.status as CalendarDayStatusType,
    note: entity.note,
    createdAt: entity.createdAt.toISOString(),
    updatedAt: entity.updatedAt.toISOString(),
  };
}
