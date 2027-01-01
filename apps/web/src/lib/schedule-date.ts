import {
  DEFAULT_SCHEDULE_TIMEZONE,
  SCHEDULE_EVENT_STATUSES,
  type ScheduleEvent,
  type ScheduleEventStatus,
} from '@daydone/shared';
import { z } from 'zod';

export const SCHEDULE_VIEWS = ['week', 'month', 'agenda'] as const;
export type ScheduleViewMode = (typeof SCHEDULE_VIEWS)[number];

/** Jumlah hari yang ditampilkan pada tampilan Agenda (14 hari <= batas 62 hari API). */
export const AGENDA_RANGE_DAYS = 14;
/** Pergeseran hari untuk tombol Sebelumnya/Berikutnya pada tampilan Minggu & Agenda. */
export const AGENDA_STEP_DAYS = 7;

const uuidSchema = z.uuid();

export interface ZonedDateTimeParts {
  date: string;
  time: string;
  hours: number;
  minutes: number;
  totalMinutes: number;
}

export interface ScheduleQueryRange {
  from: string;
  to: string;
  startDate: string;
  endDate: string;
  daysCount: number;
}

export interface ScheduleUrlState {
  view: ScheduleViewMode;
  date: string;
  tagId?: string;
  status?: ScheduleEventStatus;
}

export interface ParsedScheduleUrlState extends ScheduleUrlState {
  /** Bernilai true bila terdapat parameter URL tidak valid yang telah dinormalisasi. */
  wasNormalized: boolean;
}

export function isValidIanaTimeZone(tz: string): boolean {
  if (!/^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)*$/.test(tz)) {
    return false;
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function resolveScheduleTimeZone(tz?: string | null): string {
  if (tz && isValidIanaTimeZone(tz)) return tz;
  return DEFAULT_SCHEDULE_TIMEZONE;
}

export function isValidYmd(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function parseYmdUtc(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatUtcYmd(date: Date): string {
  const y = String(date.getUTCFullYear()).padStart(4, '0');
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftYmd(ymd: string, deltaDays: number): string {
  const dt = parseYmdUtc(ymd);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return formatUtcYmd(dt);
}

export function shiftYmdByMonths(ymd: string, deltaMonths: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const monthIdx = y * 12 + (m - 1) + deltaMonths;
  const targetYear = Math.floor(monthIdx / 12);
  const targetMonth = (((monthIdx % 12) + 12) % 12) + 1;
  const maxDay = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();
  const safeDay = Math.min(d, maxDay);
  return `${String(targetYear).padStart(4, '0')}-${String(targetMonth).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

export function diffYmdDays(startYmd: string, endYmd: string): number {
  const ms = parseYmdUtc(endYmd).getTime() - parseYmdUtc(startYmd).getTime();
  return Math.round(ms / 86_400_000);
}

/** Mengembalikan 7 tanggal (Senin–Minggu) yang memuat `anchorDate` secara murni (bebas TZ mesin). */
export function getMondayWeekDates(anchorDate: string): string[] {
  const dayOfWeek = parseYmdUtc(anchorDate).getUTCDay(); // 0=Min..6=Sab
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = shiftYmd(anchorDate, offsetToMonday);
  return Array.from({ length: 7 }, (_, i) => shiftYmd(monday, i));
}

/**
 * Mengembalikan grid bulan penuh tepat 6 minggu (42 tanggal, dimulai Senin),
 * mencakup tanggal bulan sebelumnya dan sesudahnya.
 */
export function getSixWeekMonthGrid(anchorDate: string): {
  month: string;
  dates: string[];
} {
  const month = anchorDate.slice(0, 7);
  const firstOfMonth = `${month}-01`;
  const firstUtcDay = parseYmdUtc(firstOfMonth).getUTCDay();
  const leadingDays = (firstUtcDay + 6) % 7;
  const gridStart = shiftYmd(firstOfMonth, -leadingDays);
  const dates = Array.from({ length: 42 }, (_, i) => shiftYmd(gridStart, i));
  return { month, dates };
}

/** Mengembalikan rentang tanggal Agenda (14 hari berturut-turut mulai dari `anchorDate`). */
export function getAgendaRangeDates(
  anchorDate: string,
  spanDays = AGENDA_RANGE_DAYS,
): string[] {
  return Array.from({ length: spanDays }, (_, i) => shiftYmd(anchorDate, i));
}

/**
 * Menghitung offset zona waktu (dalam menit, positif untuk timur UTC seperti +420 WIB)
 * pada instant `utcDate` menggunakan `Intl.DateTimeFormat`.
 */
export function getTimeZoneOffsetMinutes(
  utcDate: Date,
  timeZone: string = DEFAULT_SCHEDULE_TIMEZONE,
): number {
  const tz = resolveScheduleTimeZone(timeZone);
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(utcDate);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? '0');

  const year = get('year');
  const month = get('month');
  const day = get('day');
  const rawHour = get('hour');
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = get('minute');
  const second = get('second');

  const asUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const utcFlooredMs = Math.floor(utcDate.getTime() / 1000) * 1000;
  return Math.round((asUtcMs - utcFlooredMs) / 60_000);
}

export function formatOffsetString(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `${sign}${hh}:${mm}`;
}

/**
 * Mengonversi tanggal & jam dinding (`YYYY-MM-DD`, `HH:mm` atau `HH:mm:ss`)
 * dalam zona waktu IANA tertentu menjadi string ISO 8601 ber-offset untuk API.
 * Deterministik dan tidak bergantung pada zona waktu mesin test.
 */
export function zonedWallTimeToIso(
  dateStr: string,
  timeStr: string,
  timeZone: string = DEFAULT_SCHEDULE_TIMEZONE,
): string {
  const tz = resolveScheduleTimeZone(timeZone);
  const [y, m, d] = dateStr.split('-').map(Number);
  const timeSegments = timeStr.split(':').map(Number);
  const hh = timeSegments[0] ?? 0;
  const mm = timeSegments[1] ?? 0;
  const ss = timeSegments[2] ?? 0;

  const naiveUtcMs = Date.UTC(y, m - 1, d, hh, mm, ss);
  const firstOffset = getTimeZoneOffsetMinutes(new Date(naiveUtcMs), tz);
  const approxUtcMs = naiveUtcMs - firstOffset * 60_000;
  const resolvedOffset = getTimeZoneOffsetMinutes(new Date(approxUtcMs), tz);

  const hhPad = String(hh).padStart(2, '0');
  const mmPad = String(mm).padStart(2, '0');
  const ssPad = String(ss).padStart(2, '0');

  return `${dateStr}T${hhPad}:${mmPad}:${ssPad}${formatOffsetString(resolvedOffset)}`;
}

/**
 * Memformat ISO timestamp dari API ke komponen tanggal & jam dinding pada `timeZone`
 * tanpa pergeseran hari/jam akibat zona waktu perangkat.
 */
export function isoToZonedParts(
  isoStr: string,
  timeZone: string = DEFAULT_SCHEDULE_TIMEZONE,
): ZonedDateTimeParts {
  const tz = resolveScheduleTimeZone(timeZone);
  const date = new Date(isoStr);
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(date);
  const getStr = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '00';

  const year = getStr('year');
  const month = getStr('month');
  const day = getStr('day');
  const rawHours = Number(getStr('hour'));
  const hours = rawHours === 24 ? 0 : rawHours;
  const minutes = Number(getStr('minute'));
  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');

  return {
    date: `${year}-${month}-${day}`,
    time: `${hh}:${mm}`,
    hours,
    minutes,
    totalMinutes: hours * 60 + minutes,
  };
}

/**
 * Membangun batas ISO eksplisit untuk jadwal Sepanjang Hari (`allDay: true`):
 * `[startDate 00:00:00, (endDate + 1 hari) 00:00:00)` dalam `timeZone`.
 */
export function buildAllDayIsoBounds(
  startDate: string,
  endDate: string,
  timeZone: string = DEFAULT_SCHEDULE_TIMEZONE,
): { startAt: string; endAt: string } {
  const safeEnd = endDate >= startDate ? endDate : startDate;
  return {
    startAt: zonedWallTimeToIso(startDate, '00:00:00', timeZone),
    endAt: zonedWallTimeToIso(shiftYmd(safeEnd, 1), '00:00:00', timeZone),
  };
}

/**
 * Mengekstrak tanggal selesai inklusif untuk form edit jadwal `allDay: true`.
 * Karena batas all-day disimpan half-open (`(endDate + 1) 00:00`), jam 00:00 pada hari berikutnya
 * dikembalikan ke hari sebelumnya.
 */
export function extractAllDayInclusiveDates(
  startAt: string,
  endAt: string,
  timeZone: string = DEFAULT_SCHEDULE_TIMEZONE,
): { startDate: string; endDate: string } {
  const startParts = isoToZonedParts(startAt, timeZone);
  const endParts = isoToZonedParts(endAt, timeZone);

  if (endParts.totalMinutes === 0 && endParts.date > startParts.date) {
    return {
      startDate: startParts.date,
      endDate: shiftYmd(endParts.date, -1),
    };
  }
  return {
    startDate: startParts.date,
    endDate: endParts.date >= startParts.date ? endParts.date : startParts.date,
  };
}

/** Menghitung rentang query `from`..`to` untuk 1 tanggal kalender (kartu Beranda). */
export function getDayQueryRange(
  dateStr: string,
  timeZone: string = DEFAULT_SCHEDULE_TIMEZONE,
): ScheduleQueryRange {
  return {
    from: zonedWallTimeToIso(dateStr, '00:00:00', timeZone),
    to: zonedWallTimeToIso(shiftYmd(dateStr, 1), '00:00:00', timeZone),
    startDate: dateStr,
    endDate: dateStr,
    daysCount: 1,
  };
}

/**
 * Menghitung rentang query API sesuai view aktif:
 * - `week`: 7 hari (Senin–Minggu)
 * - `month`: 42 hari (seluruh grid 6 minggu termasuk tanggal bulan sebelum/sesudah)
 * - `agenda`: 14 hari dari `anchorDate`
 * Semuanya dijamin ketat `<= 62 hari` sesuai batas kontrak backend.
 */
export function getViewQueryRange(
  view: ScheduleViewMode,
  anchorDate: string,
  timeZone: string = DEFAULT_SCHEDULE_TIMEZONE,
): ScheduleQueryRange {
  let dates: string[];
  if (view === 'week') {
    dates = getMondayWeekDates(anchorDate);
  } else if (view === 'month') {
    dates = getSixWeekMonthGrid(anchorDate).dates;
  } else {
    dates = getAgendaRangeDates(anchorDate, AGENDA_RANGE_DAYS);
  }

  const startDate = dates[0] ?? anchorDate;
  const endDate = dates[dates.length - 1] ?? anchorDate;

  return {
    from: zonedWallTimeToIso(startDate, '00:00:00', timeZone),
    to: zonedWallTimeToIso(shiftYmd(endDate, 1), '00:00:00', timeZone),
    startDate,
    endDate,
    daysCount: dates.length,
  };
}

/** Menggeser tanggal jangkar untuk tombol Sebelumnya (-1) / Berikutnya (+1). */
export function stepAnchorDate(
  view: ScheduleViewMode,
  anchorDate: string,
  direction: -1 | 1,
): string {
  if (view === 'month') {
    return shiftYmdByMonths(anchorDate, direction);
  }
  if (view === 'week') {
    return shiftYmd(anchorDate, direction * 7);
  }
  return shiftYmd(anchorDate, direction * AGENDA_STEP_DAYS);
}

/** Memformat string tanggal YYYY-MM-DD dengan `Intl` UTC agar bebas TZ perangkat. */
export function formatYmdIndonesian(
  ymd: string,
  options: Intl.DateTimeFormatOptions,
): string {
  const dt = parseYmdUtc(ymd);
  return new Intl.DateTimeFormat('id-ID', {
    ...options,
    timeZone: 'UTC',
  }).format(dt);
}

export function formatWeekdayShortId(ymd: string): string {
  return formatYmdIndonesian(ymd, { weekday: 'short' });
}

export function formatDateLongId(ymd: string): string {
  return formatYmdIndonesian(ymd, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatDateShortId(ymd: string): string {
  return formatYmdIndonesian(ymd, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatViewRangeLabel(
  view: ScheduleViewMode,
  anchorDate: string,
): string {
  if (view === 'month') {
    return formatYmdIndonesian(`${anchorDate.slice(0, 7)}-01`, {
      month: 'long',
      year: 'numeric',
    });
  }

  const dates =
    view === 'week'
      ? getMondayWeekDates(anchorDate)
      : getAgendaRangeDates(anchorDate, AGENDA_RANGE_DAYS);
  const start = dates[0] ?? anchorDate;
  const end = dates[dates.length - 1] ?? anchorDate;

  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  const sameMonth = sameYear && start.slice(5, 7) === end.slice(5, 7);

  if (sameMonth) {
    const startDay = Number(start.slice(8, 10));
    const endFormatted = formatYmdIndonesian(end, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return `${startDay}–${endFormatted}`;
  }

  if (sameYear) {
    const startPart = formatYmdIndonesian(start, {
      day: 'numeric',
      month: 'short',
    });
    const endPart = formatYmdIndonesian(end, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return `${startPart}–${endPart}`;
  }

  return `${formatDateShortId(start)}–${formatDateShortId(end)}`;
}

/** Memformat label jam kegiatan dalam timezone jadwal. */
export function formatEventTimeRange(
  event: Pick<ScheduleEvent, 'startAt' | 'endAt' | 'timezone' | 'allDay'>,
  displayTimeZone?: string,
): string {
  const tz = resolveScheduleTimeZone(displayTimeZone ?? event.timezone);
  if (event.allDay) {
    const { startDate, endDate } = extractAllDayInclusiveDates(
      event.startAt,
      event.endAt,
      tz,
    );
    if (endDate > startDate) {
      return `Sepanjang hari · ${formatYmdIndonesian(startDate, { day: 'numeric', month: 'short' })}–${formatYmdIndonesian(endDate, { day: 'numeric', month: 'short' })}`;
    }
    return 'Sepanjang hari';
  }

  const startParts = isoToZonedParts(event.startAt, tz);
  const endParts = isoToZonedParts(event.endAt, tz);
  if (startParts.date === endParts.date) {
    return `${startParts.time}–${endParts.time}`;
  }
  if (
    endParts.date === shiftYmd(startParts.date, 1) &&
    endParts.totalMinutes === 0
  ) {
    return `${startParts.time}–24:00`;
  }
  return `${formatYmdIndonesian(startParts.date, { day: 'numeric', month: 'short' })} ${startParts.time}–${formatYmdIndonesian(endParts.date, { day: 'numeric', month: 'short' })} ${endParts.time}`;
}

/**
 * Mengurai & menormalisasi parameter URL halaman `/schedule`:
 * `view`, `date`, `tagId`, `status`.
 * Parameter tidak valid diganti aman ke nilai bawaan tanpa memicu error.
 */
export function parseScheduleUrlParams(
  searchParams: URLSearchParams,
  today: string,
  defaultView: ScheduleViewMode = 'week',
): ParsedScheduleUrlState {
  let wasNormalized = false;

  const rawView = searchParams.get('view');
  let view: ScheduleViewMode = defaultView;
  if (rawView !== null) {
    if ((SCHEDULE_VIEWS as readonly string[]).includes(rawView)) {
      view = rawView as ScheduleViewMode;
    } else {
      wasNormalized = true;
    }
  }

  const rawDate = searchParams.get('date');
  let date = today;
  if (rawDate !== null) {
    if (isValidYmd(rawDate)) {
      date = rawDate;
    } else {
      wasNormalized = true;
    }
  }

  const rawTagId = searchParams.get('tagId');
  let tagId: string | undefined;
  if (rawTagId !== null) {
    const trimmed = rawTagId.trim();
    if (uuidSchema.safeParse(trimmed).success) {
      tagId = trimmed;
      if (trimmed !== rawTagId) wasNormalized = true;
    } else {
      wasNormalized = true;
    }
  }

  const rawStatus = searchParams.get('status');
  let status: ScheduleEventStatus | undefined;
  if (rawStatus !== null) {
    if ((SCHEDULE_EVENT_STATUSES as readonly string[]).includes(rawStatus)) {
      status = rawStatus as ScheduleEventStatus;
    } else {
      wasNormalized = true;
    }
  }

  return { view, date, tagId, status, wasNormalized };
}

export function buildScheduleSearchParams(
  state: ScheduleUrlState,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set('view', state.view);
  params.set('date', state.date);
  if (state.tagId) params.set('tagId', state.tagId);
  if (state.status) params.set('status', state.status);
  return params;
}
