import {
  NON_REQUIRED_DAY_STATUSES,
  REQUIRED_DAY_STATUSES,
  type CalendarDayEvaluation,
  type CalendarDayStatus,
  type CalendarDayStatusType,
  type CalendarMonthSummary,
  type CalendarPeriodProgress,
  type InternshipPeriod,
} from './types/calendar.types.js';

type CalendarPeriodLike = Pick<
  InternshipPeriod,
  'startDate' | 'endDate' | 'workdays' | 'targetLogCount'
>;

type CalendarDayStatusLike = Pick<CalendarDayStatus, 'date' | 'status' | 'note'>;

const NON_REQUIRED_SET: ReadonlySet<CalendarDayStatusType> = new Set(
  NON_REQUIRED_DAY_STATUSES,
);

const REQUIRED_SET: ReadonlySet<CalendarDayStatusType> = new Set(
  REQUIRED_DAY_STATUSES,
);

/**
 * Mengembalikan hari dalam minggu (0 = Minggu .. 6 = Sabtu) untuk string tanggal ISO
 * memakai aritmetika UTC murni sehingga deterministik lintas zona waktu server/client.
 */
export function getIsoDayOfWeek(dateStr: string): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/**
 * Menggeser tanggal ISO `YYYY-MM-DD` sebanyak `offsetDays` hari memakai kalender UTC murni.
 */
export function shiftIsoDate(dateStr: string, offsetDays: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + offsetDays));
  const y = String(shifted.getUTCFullYear()).padStart(4, '0');
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Menghitung selisih hari kalender (`toDate - fromDate`) memakai UTC murni.
 */
export function diffIsoDays(fromDate: string, toDate: string): number {
  const [fy, fm, fd] = fromDate.split('-').map(Number);
  const [ty, tm, td] = toDate.split('-').map(Number);
  return Math.round(
    (Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000,
  );
}

/** Mengembalikan jumlah hari dalam bulan `YYYY-MM`. */
export function getDaysInIsoMonth(month: string): number {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
}

/** Mengembalikan batas tanggal pertama dan terakhir dari bulan `YYYY-MM`. */
export function getIsoMonthBounds(month: string): {
  startDate: string;
  endDate: string;
} {
  const days = getDaysInIsoMonth(month);
  return {
    startDate: `${month}-01`,
    endDate: `${month}-${String(days).padStart(2, '0')}`,
  };
}

/** Memeriksa apakah dua rentang tanggal inklusif [aStart..aEnd] dan [bStart..bEnd] saling bertumpukan. */
export function doDateRangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

export function isExemptCalendarDayStatus(
  status: CalendarDayStatusType | null | undefined,
): boolean {
  return status !== null && status !== undefined && NON_REQUIRED_SET.has(status);
}

export function isRequiredCalendarDayStatus(
  status: CalendarDayStatusType | null | undefined,
): boolean {
  return status !== null && status !== undefined && REQUIRED_SET.has(status);
}

function buildStatusMap(
  statuses: readonly CalendarDayStatusLike[] | ReadonlyMap<string, CalendarDayStatusLike>,
): ReadonlyMap<string, CalendarDayStatusLike> {
  if (!Array.isArray(statuses)) {
    return statuses as ReadonlyMap<string, CalendarDayStatusLike>;
  }
  const map = new Map<string, CalendarDayStatusLike>();
  for (const item of statuses) {
    map.set(item.date, item);
  }
  return map;
}

/**
 * Mengevaluasi semantik kewajiban logbook untuk satu tanggal terhadap periode aktif
 * dan daftar status khusus.
 */
export function evaluateCalendarDay(
  date: string,
  period: CalendarPeriodLike | null,
  statuses: readonly CalendarDayStatusLike[] | ReadonlyMap<string, CalendarDayStatusLike>,
): CalendarDayEvaluation {
  if (!period || date < period.startDate || date > period.endDate) {
    return {
      date,
      inPeriod: false,
      isRoutineWorkday: false,
      isRequired: false,
      status: null,
      note: null,
      kind: 'OUTSIDE_PERIOD',
    };
  }

  const isRoutineWorkday = period.workdays.includes(getIsoDayOfWeek(date));
  const statusMap = buildStatusMap(statuses);
  const record = statusMap.get(date);
  const status = record?.status ?? null;
  const note = record?.note ?? null;

  if (isExemptCalendarDayStatus(status)) {
    return {
      date,
      inPeriod: true,
      isRoutineWorkday,
      isRequired: false,
      status,
      note,
      kind: 'EXEMPT_STATUS',
    };
  }

  if (isRequiredCalendarDayStatus(status)) {
    return {
      date,
      inPeriod: true,
      isRoutineWorkday,
      isRequired: true,
      status,
      note,
      kind: 'REQUIRED_STATUS',
    };
  }

  if (isRoutineWorkday) {
    return {
      date,
      inPeriod: true,
      isRoutineWorkday: true,
      isRequired: true,
      status: null,
      note: null,
      kind: 'REQUIRED_WORKDAY',
    };
  }

  return {
    date,
    inPeriod: true,
    isRoutineWorkday: false,
    isRequired: false,
    status: null,
    note: null,
    kind: 'NON_WORKDAY',
  };
}

/** Menentukan apakah satu tanggal wajib memiliki logbook berdasarkan periode dan status khusus. */
export function isDateRequiredForLogbook(
  date: string,
  period: CalendarPeriodLike | null,
  statuses: readonly CalendarDayStatusLike[] | ReadonlyMap<string, CalendarDayStatusLike>,
): boolean {
  return evaluateCalendarDay(date, period, statuses).isRequired;
}

/**
 * Menghitung ringkasan bulan (hari wajib berjalan, terisi, hari kosong, hari tidak wajib,
 * WFH, hari kerja tambahan, dan completion rate) secara deterministik untuk `month` (YYYY-MM).
 */
export function computeCalendarMonthSummary(
  month: string,
  today: string,
  period: CalendarPeriodLike,
  statuses: readonly CalendarDayStatusLike[],
  loggedDates: readonly string[],
): CalendarMonthSummary {
  const { startDate, endDate } = getIsoMonthBounds(month);
  const statusMap = buildStatusMap(statuses);
  const loggedSet = new Set(loggedDates);

  let requiredDaysElapsed = 0;
  let requiredDaysFilled = 0;
  let totalLoggedDaysInMonth = 0;
  let exemptDaysCount = 0;
  let wfhDaysCount = 0;
  let extraWorkdaysCount = 0;
  const missingDates: string[] = [];

  for (let cursor = startDate; cursor <= endDate; cursor = shiftIsoDate(cursor, 1)) {
    if (loggedSet.has(cursor)) {
      totalLoggedDaysInMonth += 1;
    }

    const evaluation = evaluateCalendarDay(cursor, period, statusMap);
    if (!evaluation.inPeriod) {
      continue;
    }

    if (evaluation.kind === 'EXEMPT_STATUS') {
      exemptDaysCount += 1;
    } else if (evaluation.status === 'WFH') {
      wfhDaysCount += 1;
    } else if (evaluation.status === 'EXTRA_WORKDAY') {
      extraWorkdaysCount += 1;
    }

    if (cursor <= today && evaluation.isRequired) {
      requiredDaysElapsed += 1;
      if (loggedSet.has(cursor)) {
        requiredDaysFilled += 1;
      } else {
        missingDates.push(cursor);
      }
    }
  }

  const completionRate =
    requiredDaysElapsed > 0
      ? Math.min(100, Math.round((requiredDaysFilled / requiredDaysElapsed) * 100))
      : 0;

  return {
    month,
    requiredDaysElapsed,
    requiredDaysFilled,
    totalLoggedDaysInMonth,
    missingDates,
    exemptDaysCount,
    wfhDaysCount,
    extraWorkdaysCount,
    completionRate,
  };
}

/**
 * Menghitung streak kewajiban logbook mundur dari `today` berdasarkan Kalender Magang:
 * - Hari tidak wajib (`HOLIDAY`, `LEAVE`, `SICK`, `PERMISSION`, hari non-kerja rutin)
 *   dilewati tanpa memutus maupun menambah streak (meski pengguna menulis logbook di hari tersebut).
 * - `WFH` dan `EXTRA_WORKDAY` tetap wajib dan dihitung ke streak bila terisi (memutus streak bila lampau & kosong).
 * - Hari ini (`today`) yang wajib tetapi belum diisi belum memutus streak sebelum hari berakhir.
 */
export function calculateCalendarStreak(
  period: CalendarPeriodLike,
  statuses: readonly CalendarDayStatusLike[],
  loggedDates: readonly string[],
  today: string,
): number {
  if (today < period.startDate) {
    return 0;
  }

  const statusMap = buildStatusMap(statuses);
  const loggedSet = new Set(loggedDates);
  const effectiveAnchor = today > period.endDate ? period.endDate : today;

  let cursor = effectiveAnchor;
  let streak = 0;

  while (cursor >= period.startDate) {
    const evaluation = evaluateCalendarDay(cursor, period, statusMap);

    if (!evaluation.isRequired) {
      cursor = shiftIsoDate(cursor, -1);
      continue;
    }

    if (loggedSet.has(cursor)) {
      streak += 1;
      cursor = shiftIsoDate(cursor, -1);
      continue;
    }

    // Hari ini yang wajib tetapi belum terisi tidak memutus streak sebelum hari berakhir.
    if (cursor === today) {
      cursor = shiftIsoDate(cursor, -1);
      continue;
    }

    break;
  }

  return streak;
}

/**
 * Menghitung progress keseluruhan satu periode magang sampai `today`:
 * total hari wajib, hari wajib berjalan, hari wajib terisi, sisa hari wajib, dan sisa hari kalender.
 */
export function computeCalendarPeriodProgress(
  period: CalendarPeriodLike,
  statuses: readonly CalendarDayStatusLike[],
  loggedDates: readonly string[],
  today: string,
): CalendarPeriodProgress {
  const statusMap = buildStatusMap(statuses);
  const loggedSet = new Set(loggedDates);

  let totalRequiredDays = 0;
  let requiredDaysElapsed = 0;
  let requiredDaysFilled = 0;

  for (
    let cursor = period.startDate;
    cursor <= period.endDate;
    cursor = shiftIsoDate(cursor, 1)
  ) {
    const evaluation = evaluateCalendarDay(cursor, period, statusMap);
    if (!evaluation.isRequired) {
      continue;
    }

    totalRequiredDays += 1;
    if (cursor <= today) {
      requiredDaysElapsed += 1;
      if (loggedSet.has(cursor)) {
        requiredDaysFilled += 1;
      }
    }
  }

  const remainingRequiredDays = Math.max(0, totalRequiredDays - requiredDaysElapsed);
  const remainingCalendarDays =
    today < period.startDate
      ? diffIsoDays(period.startDate, period.endDate) + 1
      : today > period.endDate
        ? 0
        : diffIsoDays(today, period.endDate);

  const denominator =
    period.targetLogCount && period.targetLogCount > 0
      ? period.targetLogCount
      : totalRequiredDays;
  const completionRate =
    denominator > 0
      ? Math.min(100, Math.round((requiredDaysFilled / denominator) * 100))
      : 0;

  return {
    totalRequiredDays,
    requiredDaysElapsed,
    requiredDaysFilled,
    remainingRequiredDays,
    remainingCalendarDays,
    targetLogCount: period.targetLogCount,
    completionRate,
  };
}
