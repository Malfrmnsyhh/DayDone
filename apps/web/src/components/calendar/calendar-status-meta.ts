import {
  CALENDAR_DAY_STATUS_LABELS,
  type CalendarDayStatusType,
} from '@daydone/shared';

export interface CalendarStatusVisualMeta {
  label: string;
  shortLabel: string;
  description: string;
  isRequired: boolean;
  cellClassName: string;
  badgeClassName: string;
  dotClassName: string;
}

export const CALENDAR_STATUS_VISUAL_META: Record<
  CalendarDayStatusType,
  CalendarStatusVisualMeta
> = {
  HOLIDAY: {
    label: CALENDAR_DAY_STATUS_LABELS.HOLIDAY,
    shortLabel: 'Lbr',
    description: 'Tidak wajib logbook, tidak memutus atau menambah streak.',
    isRequired: false,
    cellClassName:
      'border-bento-lilac-border bg-bento-lilac text-bento-lilac-ink',
    badgeClassName:
      'border-bento-lilac-border bg-bento-lilac text-bento-lilac-ink',
    dotClassName: 'bg-bento-lilac-border',
  },
  LEAVE: {
    label: CALENDAR_DAY_STATUS_LABELS.LEAVE,
    shortLabel: 'Cuti',
    description: 'Tidak wajib logbook, tidak memutus atau menambah streak.',
    isRequired: false,
    cellClassName:
      'border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink',
    badgeClassName:
      'border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink',
    dotClassName: 'bg-accent',
  },
  SICK: {
    label: CALENDAR_DAY_STATUS_LABELS.SICK,
    shortLabel: 'Skt',
    description: 'Tidak wajib logbook, tidak memutus atau menambah streak.',
    isRequired: false,
    cellClassName: 'border-danger-border bg-danger-bg text-danger-ink',
    badgeClassName: 'border-danger-border bg-danger-bg text-danger-ink',
    dotClassName: 'bg-danger-solid',
  },
  PERMISSION: {
    label: CALENDAR_DAY_STATUS_LABELS.PERMISSION,
    shortLabel: 'Izin',
    description: 'Tidak wajib logbook, tidak memutus atau menambah streak.',
    isRequired: false,
    cellClassName: 'border-warning-border bg-warning-bg text-warning-ink',
    badgeClassName: 'border-warning-border bg-warning-bg text-warning-ink',
    dotClassName: 'bg-warning-solid',
  },
  WFH: {
    label: CALENDAR_DAY_STATUS_LABELS.WFH,
    shortLabel: 'WFH',
    description: 'Tetap wajib logbook dan dihitung ke progress serta streak.',
    isRequired: true,
    cellClassName: 'border-bento-sky-border bg-bento-sky text-bento-sky-ink',
    badgeClassName: 'border-bento-sky-border bg-bento-sky text-bento-sky-ink',
    dotClassName: 'bg-bento-sky-border',
  },
  EXTRA_WORKDAY: {
    label: CALENDAR_DAY_STATUS_LABELS.EXTRA_WORKDAY,
    shortLabel: 'Tmb',
    description:
      'Tetap wajib logbook meskipun jatuh pada hari yang biasanya non-kerja.',
    isRequired: true,
    cellClassName:
      'border-bento-amber-border bg-bento-amber text-bento-amber-ink',
    badgeClassName:
      'border-bento-amber-border bg-bento-amber text-bento-amber-ink',
    dotClassName: 'bg-bento-amber-border',
  },
};

/** Urutan tampilan hari kerja (Senin -> Minggu) dengan nilai JS 0=Min..6=Sab. */
export const WORKDAY_OPTIONS: ReadonlyArray<{
  day: number;
  shortLabel: string;
  fullLabel: string;
}> = [
  { day: 1, shortLabel: 'Sen', fullLabel: 'Senin' },
  { day: 2, shortLabel: 'Sel', fullLabel: 'Selasa' },
  { day: 3, shortLabel: 'Rab', fullLabel: 'Rabu' },
  { day: 4, shortLabel: 'Kam', fullLabel: 'Kamis' },
  { day: 5, shortLabel: 'Jum', fullLabel: 'Jumat' },
  { day: 6, shortLabel: 'Sab', fullLabel: 'Sabtu' },
  { day: 0, shortLabel: 'Min', fullLabel: 'Minggu' },
];

export function formatWorkdaysSummary(workdays: readonly number[]): string {
  const ordered = WORKDAY_OPTIONS.filter((opt) => workdays.includes(opt.day));
  if (ordered.length === 0) return 'Belum diatur';
  if (
    ordered.length === 5 &&
    ordered.every((opt, idx) => opt.day === idx + 1)
  ) {
    return 'Senin–Jumat';
  }
  return ordered.map((opt) => opt.shortLabel).join(', ');
}
