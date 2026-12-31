import {
  evaluateCalendarDay,
  getIsoDayOfWeek,
  getIsoMonthBounds,
  shiftIsoDate,
} from './calendar.js';
import type {
  CalendarDayStatus,
  CalendarOverview,
  InternshipPeriod,
} from './types/calendar.types.js';
import type { LogTagDistributionItem } from './types/log.types.js';
import type {
  RecapConsistencyDonutData,
  RecapStatusCompositionData,
  RecapStatusCompositionKey,
  RecapStatusCompositionSegment,
  RecapTagDistributionSummary,
  RecapWeeklyConsistencyBucket,
} from './types/recap-visuals.types.js';

export type RecapCalendarContext = Pick<
  CalendarOverview,
  'hasActivePeriod' | 'activePeriod' | 'dayStatuses'
>;

interface ResolvedCalendarContext {
  activePeriod: Pick<
    InternshipPeriod,
    'name' | 'startDate' | 'endDate' | 'workdays' | 'targetLogCount'
  > | null;
  statusMap: ReadonlyMap<
    string,
    Pick<CalendarDayStatus, 'date' | 'status' | 'note'>
  >;
}

function resolveCalendarContext(
  calendarContext: RecapCalendarContext | null | undefined,
): ResolvedCalendarContext {
  if (!calendarContext?.hasActivePeriod || !calendarContext.activePeriod) {
    return { activePeriod: null, statusMap: new Map() };
  }

  const statusMap = new Map<
    string,
    Pick<CalendarDayStatus, 'date' | 'status' | 'note'>
  >();
  for (const item of calendarContext.dayStatuses ?? []) {
    statusMap.set(item.date, item);
  }
  return {
    activePeriod: calendarContext.activePeriod,
    statusMap,
  };
}

function isDateRequiredInContext(
  date: string,
  context: ResolvedCalendarContext,
): boolean {
  if (context.activePeriod) {
    return evaluateCalendarDay(date, context.activePeriod, context.statusMap)
      .isRequired;
  }
  const dow = getIsoDayOfWeek(date);
  return dow >= 1 && dow <= 5;
}

/**
 * Menghitung data donut konsistensi logbook pada bulan terpilih sampai `today`.
 * Hanya hari wajib yang sudah berjalan masuk ke penyebut; logbook pada hari tidak wajib
 * tidak mengubah konsistensi kewajiban.
 */
export function computeRecapConsistencyDonut(
  month: string,
  today: string,
  loggedDates: readonly string[],
  calendarContext?: RecapCalendarContext | null,
): RecapConsistencyDonutData {
  const { startDate, endDate } = getIsoMonthBounds(month);
  const context = resolveCalendarContext(calendarContext);
  const loggedSet = new Set(loggedDates);

  let requiredDaysElapsed = 0;
  let filledDays = 0;
  let optionalLoggedDays = 0;

  for (
    let cursor = startDate;
    cursor <= endDate;
    cursor = shiftIsoDate(cursor, 1)
  ) {
    const isRequired = isDateRequiredInContext(cursor, context);
    const hasLog = loggedSet.has(cursor);

    if (cursor > today) {
      continue;
    }

    if (isRequired) {
      requiredDaysElapsed += 1;
      if (hasLog) {
        filledDays += 1;
      }
    } else if (hasLog) {
      optionalLoggedDays += 1;
    }
  }

  const missingDays = requiredDaysElapsed - filledDays;
  const hasElapsedRequiredDays = requiredDaysElapsed > 0;
  const percentage = hasElapsedRequiredDays
    ? Math.min(100, Math.round((filledDays / requiredDaysElapsed) * 100))
    : null;

  return {
    month,
    mode: context.activePeriod ? 'CALENDAR' : 'FALLBACK_MON_FRI',
    hasElapsedRequiredDays,
    requiredDaysElapsed,
    filledDays,
    missingDays,
    percentage,
    optionalLoggedDays,
  };
}

/**
 * Memecah bulan terpilih menjadi bucket minggu kalender Senin–Minggu yang beririsan
 * dengan bulan tersebut (hanya tanggal dalam bulan terpilih yang dihitung).
 */
export function computeRecapWeeklyConsistency(
  month: string,
  today: string,
  loggedDates: readonly string[],
  calendarContext?: RecapCalendarContext | null,
): RecapWeeklyConsistencyBucket[] {
  const { startDate, endDate } = getIsoMonthBounds(month);
  const context = resolveCalendarContext(calendarContext);
  const loggedSet = new Set(loggedDates);

  const buckets: RecapWeeklyConsistencyBucket[] = [];
  let weekStart = startDate;
  let weekNumber = 1;

  while (weekStart <= endDate) {
    const startDow = getIsoDayOfWeek(weekStart); // 0=Min, 1=Sen .. 6=Sab
    const daysUntilSunday = startDow === 0 ? 0 : 7 - startDow;
    const rawWeekEnd = shiftIsoDate(weekStart, daysUntilSunday);
    const weekEnd = rawWeekEnd <= endDate ? rawWeekEnd : endDate;

    let requiredDaysElapsed = 0;
    let filledDays = 0;

    for (
      let cursor = weekStart;
      cursor <= weekEnd;
      cursor = shiftIsoDate(cursor, 1)
    ) {
      if (cursor > today) {
        continue;
      }
      if (isDateRequiredInContext(cursor, context)) {
        requiredDaysElapsed += 1;
        if (loggedSet.has(cursor)) {
          filledDays += 1;
        }
      }
    }

    const missingDays = requiredDaysElapsed - filledDays;
    const state =
      weekStart > today
        ? 'UPCOMING'
        : requiredDaysElapsed === 0
          ? 'NO_REQUIRED_DAYS'
          : 'ACTIVE';
    const percentage =
      state === 'ACTIVE'
        ? Math.min(100, Math.round((filledDays / requiredDaysElapsed) * 100))
        : null;

    buckets.push({
      weekNumber,
      label: `Minggu ${weekNumber}`,
      startDate: weekStart,
      endDate: weekEnd,
      requiredDaysElapsed,
      filledDays,
      missingDays,
      percentage,
      state,
    });

    weekStart = shiftIsoDate(weekEnd, 1);
    weekNumber += 1;
  }

  return buckets;
}

/**
 * Mengurutkan distribusi tag secara deterministik (logCount menurun, lalu nama menaik),
 * mengambil maksimal `maxTopTags` (default 6), dan menggabungkan sisanya ke `Lainnya`.
 */
export function summarizeRecapTagDistribution(
  tagDistribution: readonly LogTagDistributionItem[] | undefined,
  taggedLogCount = 0,
  untaggedLogCount = 0,
  maxTopTags = 6,
): RecapTagDistributionSummary {
  const validItems = (tagDistribution ?? [])
    .filter((item) => item.logCount > 0)
    .slice()
    .sort((a, b) => {
      if (b.logCount !== a.logCount) return b.logCount - a.logCount;
      const cmp = a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
      return cmp !== 0 ? cmp : a.name.localeCompare(b.name);
    });

  const entries = validItems.slice(0, maxTopTags);
  const overflow = validItems.slice(maxTopTags);

  const otherEntry =
    overflow.length > 0
      ? {
          label: 'Lainnya',
          tagCount: overflow.length,
          logCount: overflow.reduce((sum, item) => sum + item.logCount, 0),
        }
      : null;

  const allCounts = [
    ...entries.map((item) => item.logCount),
    ...(otherEntry ? [otherEntry.logCount] : []),
  ];
  const maxCount = allCounts.length > 0 ? Math.max(...allCounts) : 0;

  return {
    entries,
    otherEntry,
    maxCount,
    taggedLogCount,
    untaggedLogCount,
    hasTaggedLogs: entries.length > 0,
  };
}

const STATUS_COMPOSITION_META: ReadonlyArray<{
  key: RecapStatusCompositionKey;
  label: string;
}> = [
  { key: 'ROUTINE_WORKDAY', label: 'Hari kerja rutin' },
  { key: 'WFH', label: 'WFH' },
  { key: 'EXTRA_WORKDAY', label: 'Hari kerja tambahan' },
  { key: 'EXEMPT', label: 'Libur / Cuti / Sakit / Izin' },
  { key: 'ROUTINE_NON_WORKDAY', label: 'Hari non-kerja rutin' },
];

/**
 * Menghitung komposisi 5 kategori saling eksklusif untuk hari terjadwal dalam irisan
 * bulan terpilih dan periode magang aktif. Mengembalikan `null` bila tidak ada periode aktif.
 */
export function computeRecapStatusComposition(
  month: string,
  calendarContext?: RecapCalendarContext | null,
): RecapStatusCompositionData | null {
  const context = resolveCalendarContext(calendarContext);
  if (!context.activePeriod) {
    return null;
  }

  const { startDate: monthStart, endDate: monthEnd } = getIsoMonthBounds(month);
  const intersectionStart =
    monthStart >= context.activePeriod.startDate
      ? monthStart
      : context.activePeriod.startDate;
  const intersectionEnd =
    monthEnd <= context.activePeriod.endDate
      ? monthEnd
      : context.activePeriod.endDate;

  const counts: Record<RecapStatusCompositionKey, number> = {
    ROUTINE_WORKDAY: 0,
    WFH: 0,
    EXTRA_WORKDAY: 0,
    EXEMPT: 0,
    ROUTINE_NON_WORKDAY: 0,
  };

  if (intersectionStart > intersectionEnd) {
    return {
      month,
      periodName: context.activePeriod.name,
      intersectionStart: null,
      intersectionEnd: null,
      totalDaysInIntersection: 0,
      segments: STATUS_COMPOSITION_META.map((meta) => ({
        key: meta.key,
        label: meta.label,
        count: 0,
        percentage: 0,
      })),
    };
  }

  let totalDaysInIntersection = 0;
  for (
    let cursor = intersectionStart;
    cursor <= intersectionEnd;
    cursor = shiftIsoDate(cursor, 1)
  ) {
    totalDaysInIntersection += 1;
    const evaluation = evaluateCalendarDay(
      cursor,
      context.activePeriod,
      context.statusMap,
    );

    if (evaluation.kind === 'EXEMPT_STATUS') {
      counts.EXEMPT += 1;
    } else if (evaluation.status === 'WFH') {
      counts.WFH += 1;
    } else if (evaluation.status === 'EXTRA_WORKDAY') {
      counts.EXTRA_WORKDAY += 1;
    } else if (evaluation.kind === 'REQUIRED_WORKDAY') {
      counts.ROUTINE_WORKDAY += 1;
    } else {
      counts.ROUTINE_NON_WORKDAY += 1;
    }
  }

  const segments: RecapStatusCompositionSegment[] = STATUS_COMPOSITION_META.map(
    (meta) => ({
      key: meta.key,
      label: meta.label,
      count: counts[meta.key],
      percentage:
        totalDaysInIntersection > 0
          ? Math.round((counts[meta.key] / totalDaysInIntersection) * 100)
          : 0,
    }),
  );

  return {
    month,
    periodName: context.activePeriod.name,
    intersectionStart,
    intersectionEnd,
    totalDaysInIntersection,
    segments,
  };
}
