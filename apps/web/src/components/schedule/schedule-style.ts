import type {
  ScheduleEvent,
  ScheduleEventStatus,
  TagColor,
} from '@daydone/shared';
import type { BadgeVariant } from '../ui/badge.js';
import { TAG_COLOR_CLASSES, TAG_DOT_CLASSES } from '../tags/tag-badge.js';

export interface ScheduleStatusMeta {
  label: string;
  shortLabel: string;
  badgeVariant: BadgeVariant;
}

export const SCHEDULE_STATUS_META: Record<
  ScheduleEventStatus,
  ScheduleStatusMeta
> = {
  SCHEDULED: {
    label: 'Terjadwal',
    shortLabel: 'Terjadwal',
    badgeVariant: 'periwinkle',
  },
  DONE: {
    label: 'Selesai',
    shortLabel: 'Selesai',
    badgeVariant: 'success',
  },
  CANCELLED: {
    label: 'Dibatalkan',
    shortLabel: 'Batal',
    badgeVariant: 'neutral',
  },
};

export interface ReminderOption {
  value: string;
  minutes: number | null;
  label: string;
}

export const SCHEDULE_REMINDER_OPTIONS: readonly ReminderOption[] = [
  { value: 'none', minutes: null, label: 'Tidak ada' },
  { value: '0', minutes: 0, label: 'Saat jadwal mulai' },
  { value: '10', minutes: 10, label: '10 menit sebelumnya' },
  { value: '30', minutes: 30, label: '30 menit sebelumnya' },
  { value: '60', minutes: 60, label: '1 jam sebelumnya' },
  { value: '1440', minutes: 1440, label: '1 hari sebelumnya' },
];

export function formatReminderLabel(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return 'Tidak ada pengingat';
  const preset = SCHEDULE_REMINDER_OPTIONS.find((o) => o.minutes === minutes);
  if (preset) return preset.label;
  if (minutes % 1440 === 0) return `${minutes / 1440} hari sebelumnya`;
  if (minutes % 60 === 0) return `${minutes / 60} jam sebelumnya`;
  return `${minutes} menit sebelumnya`;
}

/**
 * Kelas warna kartu jadwal berdasarkan tag pertama (sesuai token pastel/dark DayDone).
 * Jadwal tanpa tag memakai permukaan netral dengan aksen kiri DayDone agar tetap
 * berbeda dari jadwal bertag warna `periwinkle`.
 */
const SCHEDULE_CARD_ACCENT_BAR: Record<TagColor, string> = {
  periwinkle: 'border-l-accent',
  amber: 'border-l-warning-solid',
  sky: 'border-l-bento-sky-border',
  lilac: 'border-l-bento-lilac-border',
  emerald: 'border-l-success-solid',
};

export function getScheduleEventToneClasses(
  event: Pick<ScheduleEvent, 'tags' | 'status'>,
): {
  surfaceClassName: string;
  accentBarClassName: string;
  dotClassName: string;
  stateClassName: string;
} {
  const firstTag = event.tags[0];
  const surfaceClassName = firstTag
    ? TAG_COLOR_CLASSES[firstTag.color] ?? TAG_COLOR_CLASSES.periwinkle
    : 'border border-border-default bg-surface-subtle text-primary';

  const accentBarClassName = firstTag
    ? SCHEDULE_CARD_ACCENT_BAR[firstTag.color] ?? 'border-l-accent'
    : 'border-l-accent';

  const dotClassName = firstTag
    ? TAG_DOT_CLASSES[firstTag.color] ?? 'bg-accent'
    : 'bg-accent';

  const stateClassName =
    event.status === 'DONE'
      ? 'opacity-80'
      : event.status === 'CANCELLED'
        ? 'opacity-65'
        : '';

  return {
    surfaceClassName,
    accentBarClassName,
    dotClassName,
    stateClassName,
  };
}
