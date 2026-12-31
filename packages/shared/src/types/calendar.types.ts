/** Daftar status pengecualian harian yang diizinkan pada Kalender Magang. */
export const CALENDAR_DAY_STATUS_TYPES = [
  'HOLIDAY',
  'LEAVE',
  'SICK',
  'PERMISSION',
  'WFH',
  'EXTRA_WORKDAY',
] as const;

export type CalendarDayStatusType = (typeof CALENDAR_DAY_STATUS_TYPES)[number];

/** Status yang mengecualikan kewajiban logbook (tidak masuk hari kosong, tidak memutus/menambah streak). */
export const NON_REQUIRED_DAY_STATUSES = [
  'HOLIDAY',
  'LEAVE',
  'SICK',
  'PERMISSION',
] as const;

/** Status khusus yang tetap mewajibkan logbook (termasuk di hari non-kerja rutin). */
export const REQUIRED_DAY_STATUSES = ['WFH', 'EXTRA_WORKDAY'] as const;

/** Hari kerja rutin bawaan (Senin–Jumat, mengikuti angka JavaScript 0=Min..6=Sab). */
export const DEFAULT_INTERNSHIP_WORKDAYS = [1, 2, 3, 4, 5] as const;

export const MAX_CALENDAR_PERIOD_NAME_LENGTH = 100;
export const MAX_CALENDAR_INSTITUTION_LENGTH = 120;
export const MAX_CALENDAR_NOTE_LENGTH = 200;
export const MAX_CALENDAR_STATUS_RANGE_DAYS = 366;

export const CALENDAR_DAY_STATUS_LABELS: Record<CalendarDayStatusType, string> = {
  HOLIDAY: 'Libur',
  LEAVE: 'Cuti',
  SICK: 'Sakit',
  PERMISSION: 'Izin',
  WFH: 'WFH',
  EXTRA_WORKDAY: 'Hari Kerja Tambahan',
};

export interface InternshipPeriod {
  id: string;
  name: string;
  institution: string | null;
  /** Tanggal mulai periode (YYYY-MM-DD, kalender lokal). */
  startDate: string;
  /** Tanggal selesai periode (YYYY-MM-DD, kalender lokal). */
  endDate: string;
  /** Hari kerja rutin: angka unik 0 (Minggu) s.d. 6 (Sabtu), minimal 1 hari. */
  workdays: number[];
  /** Target jumlah logbook opsional selama periode. */
  targetLogCount: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarDayStatus {
  id: string;
  periodId: string;
  /** Tanggal kalender lokal (YYYY-MM-DD). */
  date: string;
  status: CalendarDayStatusType;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export type CalendarDayResolutionKind =
  | 'OUTSIDE_PERIOD'
  | 'NON_WORKDAY'
  | 'REQUIRED_WORKDAY'
  | 'EXEMPT_STATUS'
  | 'REQUIRED_STATUS';

export interface CalendarDayEvaluation {
  date: string;
  inPeriod: boolean;
  isRoutineWorkday: boolean;
  isRequired: boolean;
  status: CalendarDayStatusType | null;
  note: string | null;
  kind: CalendarDayResolutionKind;
}

export interface CalendarMonthSummary {
  month: string;
  requiredDaysElapsed: number;
  requiredDaysFilled: number;
  totalLoggedDaysInMonth: number;
  missingDates: string[];
  exemptDaysCount: number;
  wfhDaysCount: number;
  extraWorkdaysCount: number;
  /** Persentase keterisian hari wajib berjalan (0–100). */
  completionRate: number;
}

export interface CalendarPeriodProgress {
  totalRequiredDays: number;
  requiredDaysElapsed: number;
  requiredDaysFilled: number;
  remainingRequiredDays: number;
  remainingCalendarDays: number;
  targetLogCount: number | null;
  /** Persentase pencapaian terhadap targetLogCount (bila ada) atau totalRequiredDays (0–100). */
  completionRate: number;
}

export interface CalendarOverview {
  hasActivePeriod: boolean;
  /** Saat `hasActivePeriod=false`, client memakai fallback aturan lama Senin–Jumat. */
  fallbackMode: 'WEEKDAYS_MON_FRI' | null;
  month: string;
  today: string;
  activePeriod: InternshipPeriod | null;
  todayStatus: CalendarDayEvaluation | null;
  dayStatuses: CalendarDayStatus[];
  monthSummary: CalendarMonthSummary | null;
  streakDays: number | null;
  periodProgress: CalendarPeriodProgress | null;
}
