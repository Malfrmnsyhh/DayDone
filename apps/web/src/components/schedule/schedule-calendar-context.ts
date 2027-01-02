import {
  evaluateCalendarDay,
  type CalendarDayStatus,
  type CalendarOverview,
} from '@daydone/shared';
import { CALENDAR_STATUS_VISUAL_META } from '../calendar/calendar-status-meta.js';

export type ScheduleDayContextKind =
  | 'WORKDAY'
  | 'NON_WORKDAY'
  | 'OUTSIDE_PERIOD'
  | 'HOLIDAY'
  | 'LEAVE'
  | 'SICK'
  | 'PERMISSION'
  | 'WFH'
  | 'EXTRA_WORKDAY';

export interface ScheduleDayCalendarContext {
  kind: ScheduleDayContextKind;
  label: string;
  shortLabel: string;
  note: string | null;
  isExempt: boolean;
  badgeClassName: string;
  dotClassName: string;
}

/**
 * Menerjemahkan data Kalender Magang yang sudah ada menjadi konteks informatif
 * per tanggal untuk overlay halaman Jadwal (mini calendar, header minggu, bulan, agenda,
 * dan panel tanggal terpilih).
 *
 * Bila belum ada periode aktif (`overview === null`), mengembalikan `null` sehingga
 * halaman Jadwal tetap berfungsi penuh tanpa overlay.
 */
export function resolveScheduleDayCalendarContext(
  date: string,
  overview: CalendarOverview | null,
  extraDayStatuses?: readonly CalendarDayStatus[],
): ScheduleDayCalendarContext | null {
  if (!overview?.hasActivePeriod || !overview.activePeriod) {
    return null;
  }

  const mergedStatuses = mergeDayStatuses(
    overview.dayStatuses ?? [],
    extraDayStatuses ?? [],
  );

  const evaluated = evaluateCalendarDay(
    date,
    overview.activePeriod,
    mergedStatuses,
  );

  if (evaluated.status) {
    const meta = CALENDAR_STATUS_VISUAL_META[evaluated.status];
    return {
      kind: evaluated.status,
      label: meta.label,
      shortLabel: meta.shortLabel,
      note: evaluated.note,
      isExempt: !meta.isRequired,
      badgeClassName: meta.badgeClassName,
      dotClassName: meta.dotClassName,
    };
  }

  if (evaluated.kind === 'OUTSIDE_PERIOD') {
    return {
      kind: 'OUTSIDE_PERIOD',
      label: 'Di Luar Periode',
      shortLabel: 'Luar',
      note: null,
      isExempt: true,
      badgeClassName:
        'border-border-subtle bg-surface-subtle text-muted',
      dotClassName: 'bg-muted',
    };
  }

  if (evaluated.kind === 'NON_WORKDAY') {
    return {
      kind: 'NON_WORKDAY',
      label: 'Hari Non-Kerja',
      shortLabel: 'Non-Kerja',
      note: null,
      isExempt: true,
      badgeClassName:
        'border-border-subtle bg-surface-subtle text-secondary',
      dotClassName: 'bg-muted',
    };
  }

  return {
    kind: 'WORKDAY',
    label: 'Hari Kerja',
    shortLabel: 'Kerja',
    note: null,
    isExempt: false,
    badgeClassName:
      'border-success-border/70 bg-success-bg/70 text-success-ink',
    dotClassName: 'bg-success-solid',
  };
}

function mergeDayStatuses(
  primary: readonly CalendarDayStatus[],
  secondary: readonly CalendarDayStatus[],
): CalendarDayStatus[] {
  if (secondary.length === 0) return [...primary];
  const byDate = new Map<string, CalendarDayStatus>();
  for (const item of primary) byDate.set(item.date, item);
  for (const item of secondary) byDate.set(item.date, item);
  return Array.from(byDate.values());
}
