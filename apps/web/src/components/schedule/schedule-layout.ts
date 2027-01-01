import {
  DEFAULT_SCHEDULE_TIMEZONE,
  MAX_TAGS_PER_LOG,
  type ScheduleEvent,
} from '@daydone/shared';
import {
  isoToZonedParts,
  resolveScheduleTimeZone,
  shiftYmd,
  zonedWallTimeToIso,
} from '../../lib/schedule-date.js';

/** Tinggi satu jam pada grid mingguan (24 jam penuh = 1344px). */
export const WEEK_HOUR_HEIGHT_PX = 56;
/** Tinggi minimal kartu jadwal agar judul dan jam tetap terbaca & nyaman diklik. */
export const MIN_EVENT_CARD_HEIGHT_PX = 28;
/** Rentang jam penuh 00:00–23:00 agar tidak ada jadwal dini hari/larut malam yang terpotong hilang. */
export const WEEK_GRID_HOURS: readonly number[] = Array.from(
  { length: 24 },
  (_, hour) => hour,
);

export interface ScheduleDaySegment {
  event: ScheduleEvent;
  date: string;
  startMinutes: number;
  endMinutes: number;
  isAllDayBanner: boolean;
  startsBeforeDay: boolean;
  endsAfterDay: boolean;
  spanIndex: number;
  spanTotal: number;
}

export interface PositionedScheduleSegment extends ScheduleDaySegment {
  topPx: number;
  heightPx: number;
  column: number;
  totalColumns: number;
  leftPercent: number;
  widthPercent: number;
}

export interface TodayScheduleHighlight {
  event: ScheduleEvent;
  isOngoing: boolean;
  isNext: boolean;
}

export interface LogbookDraftFromSchedule {
  date: string;
  description: string;
  tagIds: string[];
  sourceEventId: string;
  sourceEventTitle: string;
  dateClampedToToday: boolean;
}

/**
 * Menentukan apakah suatu jadwal termasuk kategori all-day atau multi-hari
 * pada `displayTimeZone` (sehingga masuk ke strip all-day/multi-hari di grid Minggu).
 *
 * Catatan batas tengah malam: jadwal biasa yang selesai tepat pukul `00:00` pada hari
 * berikutnya (mis. `22:00–24:00`) tetap dianggap satu hari, kecuali `allDay: true`
 * atau durasinya penuh >= 24 jam (`00:00–00:00` hari berikutnya).
 */
export function isAllDayOrMultiDayEvent(
  event: Pick<ScheduleEvent, 'startAt' | 'endAt' | 'timezone' | 'allDay'>,
  displayTimeZone?: string,
): boolean {
  if (event.allDay) return true;
  const tz = resolveScheduleTimeZone(displayTimeZone ?? event.timezone);
  const startParts = isoToZonedParts(event.startAt, tz);
  const endParts = isoToZonedParts(event.endAt, tz);

  if (endParts.date === startParts.date) return false;
  if (
    endParts.date === shiftYmd(startParts.date, 1) &&
    endParts.totalMinutes === 0
  ) {
    return startParts.totalMinutes === 0;
  }
  return endParts.date > startParts.date;
}

/**
 * Memotong satu jadwal ke segmen per hari yang sedang tampil (`visibleDates`),
 * menggunakan irisan half-open `[day 00:00, nextDay 00:00)` dalam zona waktu tampilan.
 */
export function segmentEventByDays(
  event: ScheduleEvent,
  visibleDates: readonly string[],
  displayTimeZone?: string,
): ScheduleDaySegment[] {
  const tz = resolveScheduleTimeZone(displayTimeZone ?? event.timezone);
  const startMs = Date.parse(event.startAt);
  const endMs = Date.parse(event.endAt);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return [];
  }

  const isBanner = isAllDayOrMultiDayEvent(event, tz);
  const rawSegments: Omit<ScheduleDaySegment, 'spanIndex' | 'spanTotal'>[] = [];

  for (const date of visibleDates) {
    const dayStartMs = Date.parse(zonedWallTimeToIso(date, '00:00:00', tz));
    const dayEndMs = Date.parse(
      zonedWallTimeToIso(shiftYmd(date, 1), '00:00:00', tz),
    );

    if (startMs < dayEndMs && endMs > dayStartMs) {
      const segStartMs = Math.max(startMs, dayStartMs);
      const segEndMs = Math.min(endMs, dayEndMs);
      const startMinutes = Math.max(
        0,
        Math.round((segStartMs - dayStartMs) / 60_000),
      );
      const endMinutes = Math.min(
        1440,
        Math.max(startMinutes + 1, Math.round((segEndMs - dayStartMs) / 60_000)),
      );

      rawSegments.push({
        event,
        date,
        startMinutes,
        endMinutes,
        isAllDayBanner: isBanner,
        startsBeforeDay: startMs < dayStartMs,
        endsAfterDay: endMs > dayEndMs,
      });
    }
  }

  const spanTotal = rawSegments.length;
  return rawSegments.map((seg, idx) => ({
    ...seg,
    spanIndex: idx,
    spanTotal,
  }));
}

/**
 * Mengelompokkan seluruh jadwal ke segmen per tanggal terlihat.
 * Cocok untuk view Minggu, Bulan, Agenda, dan penanda titik di Mini Calendar.
 */
export function groupSegmentsByDate(
  events: readonly ScheduleEvent[],
  visibleDates: readonly string[],
  displayTimeZone: string = DEFAULT_SCHEDULE_TIMEZONE,
): Map<string, ScheduleDaySegment[]> {
  const byDate = new Map<string, ScheduleDaySegment[]>();
  for (const date of visibleDates) {
    byDate.set(date, []);
  }

  for (const event of events) {
    const segments = segmentEventByDays(event, visibleDates, displayTimeZone);
    for (const seg of segments) {
      const bucket = byDate.get(seg.date);
      if (bucket) bucket.push(seg);
    }
  }

  for (const [, list] of byDate) {
    list.sort((a, b) => {
      if (a.isAllDayBanner !== b.isAllDayBanner) {
        return a.isAllDayBanner ? -1 : 1;
      }
      if (a.startMinutes !== b.startMinutes) {
        return a.startMinutes - b.startMinutes;
      }
      if (a.endMinutes !== b.endMinutes) {
        return a.endMinutes - b.endMinutes;
      }
      return a.event.id.localeCompare(b.event.id);
    });
  }

  return byDate;
}

/**
 * Menghitung posisi vertikal (`topPx`, `heightPx`) dan tata letak kolom berdampingan
 * untuk segmen jadwal berjam yang saling tumpang tindih pada satu hari.
 */
export function layoutOverlappingTimedSegments(
  segments: readonly ScheduleDaySegment[],
  hourHeightPx: number = WEEK_HOUR_HEIGHT_PX,
): PositionedScheduleSegment[] {
  const timed = segments
    .filter((seg) => !seg.isAllDayBanner)
    .slice()
    .sort((a, b) => {
      if (a.startMinutes !== b.startMinutes) {
        return a.startMinutes - b.startMinutes;
      }
      // Durasi lebih panjang diletakkan di kolom lebih kiri agar rapi secara visual
      if (a.endMinutes !== b.endMinutes) {
        return b.endMinutes - a.endMinutes;
      }
      return a.event.id.localeCompare(b.event.id);
    });

  if (timed.length === 0) return [];

  // Bagi menjadi cluster terhubung yang saling tumpang tindih
  const clusters: ScheduleDaySegment[][] = [];
  let currentCluster: ScheduleDaySegment[] = [];
  let clusterMaxEnd = -1;

  for (const seg of timed) {
    if (currentCluster.length === 0) {
      currentCluster = [seg];
      clusterMaxEnd = seg.endMinutes;
    } else if (seg.startMinutes < clusterMaxEnd) {
      currentCluster.push(seg);
      clusterMaxEnd = Math.max(clusterMaxEnd, seg.endMinutes);
    } else {
      clusters.push(currentCluster);
      currentCluster = [seg];
      clusterMaxEnd = seg.endMinutes;
    }
  }
  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }

  const positioned: PositionedScheduleSegment[] = [];

  for (const cluster of clusters) {
    // Penempatan greedy kolom per cluster
    const columnEndMinutes: number[] = [];
    const assigned: Array<{ seg: ScheduleDaySegment; col: number }> = [];

    for (const seg of cluster) {
      let colIndex = columnEndMinutes.findIndex(
        (endMin) => endMin <= seg.startMinutes,
      );
      if (colIndex === -1) {
        colIndex = columnEndMinutes.length;
        columnEndMinutes.push(seg.endMinutes);
      } else {
        columnEndMinutes[colIndex] = seg.endMinutes;
      }
      assigned.push({ seg, col: colIndex });
    }

    const totalColumns = Math.max(1, columnEndMinutes.length);
    const widthPercent = 100 / totalColumns;

    for (const { seg, col } of assigned) {
      const topPx = (seg.startMinutes / 60) * hourHeightPx;
      const rawHeightPx = ((seg.endMinutes - seg.startMinutes) / 60) * hourHeightPx;
      const heightPx = Math.max(MIN_EVENT_CARD_HEIGHT_PX, rawHeightPx);

      positioned.push({
        ...seg,
        topPx,
        heightPx,
        column: col,
        totalColumns,
        leftPercent: col * widthPercent,
        widthPercent,
      });
    }
  }

  return positioned;
}

/**
 * Mendeteksi konflik jadwal aktif yang tumpang tindih dengan rentang kandidat.
 * - Mengabaikan jadwal dengan id === `excludeEventId` (saat mengedit diri sendiri).
 * - Mengabaikan jadwal berstatus `CANCELLED` (jadwal batal bukan konflik aktif).
 * - Memakai semantik irisan ketat: `candStart < evEnd && candEnd > evStart`.
 */
export function detectScheduleConflicts(
  candidate: { startAt: string; endAt: string; excludeEventId?: string },
  existingEvents: readonly ScheduleEvent[],
): ScheduleEvent[] {
  const candStart = Date.parse(candidate.startAt);
  const candEnd = Date.parse(candidate.endAt);
  if (!Number.isFinite(candStart) || !Number.isFinite(candEnd) || candEnd <= candStart) {
    return [];
  }

  return existingEvents
    .filter((ev) => {
      if (candidate.excludeEventId && ev.id === candidate.excludeEventId) {
        return false;
      }
      if (ev.status === 'CANCELLED') {
        return false;
      }
      const evStart = Date.parse(ev.startAt);
      const evEnd = Date.parse(ev.endAt);
      return candStart < evEnd && candEnd > evStart;
    })
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
}

/**
 * Memilih maksimal `maxItems` (default 3) jadwal hari ini untuk kartu Beranda,
 * menonjolkan jadwal yang sedang berlangsung atau jadwal aktif berikutnya.
 */
export function pickTodayScheduleHighlights(
  events: readonly ScheduleEvent[],
  nowIso: string,
  maxItems = 3,
): { items: TodayScheduleHighlight[]; totalCount: number } {
  const nowMs = Date.parse(nowIso);
  const sorted = events
    .slice()
    .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));

  const ongoing: ScheduleEvent[] = [];
  const upcoming: ScheduleEvent[] = [];
  const otherScheduled: ScheduleEvent[] = [];
  const done: ScheduleEvent[] = [];
  const cancelled: ScheduleEvent[] = [];

  for (const ev of sorted) {
    const startMs = Date.parse(ev.startAt);
    const endMs = Date.parse(ev.endAt);

    if (ev.status === 'CANCELLED') {
      cancelled.push(ev);
    } else if (ev.status === 'DONE') {
      done.push(ev);
    } else if (startMs <= nowMs && nowMs < endMs) {
      ongoing.push(ev);
    } else if (startMs > nowMs) {
      upcoming.push(ev);
    } else {
      otherScheduled.push(ev);
    }
  }

  const ordered = [
    ...ongoing,
    ...upcoming,
    ...otherScheduled,
    ...done,
    ...cancelled,
  ];
  const nextUpcomingId = ongoing.length === 0 ? upcoming[0]?.id : undefined;

  const items: TodayScheduleHighlight[] = ordered
    .slice(0, maxItems)
    .map((event) => {
      const startMs = Date.parse(event.startAt);
      const endMs = Date.parse(event.endAt);
      const isOngoing =
        event.status === 'SCHEDULED' && startMs <= nowMs && nowMs < endMs;
      const isNext = !isOngoing && event.id === nextUpcomingId;
      return { event, isOngoing, isNext };
    });

  return { items, totalCount: sorted.length };
}

/**
 * Menyusun draft logbook yang mudah diedit dari jadwal berstatus `DONE`.
 * Tidak pernah menyimpan otomatis; hanya menyiapkan nilai awal form `/logs/new`.
 */
export function buildLogbookDraftFromSchedule(
  event: ScheduleEvent,
  availableTagIds: readonly string[],
  today: string,
): LogbookDraftFromSchedule {
  const tz = resolveScheduleTimeZone(event.timezone);
  const startParts = isoToZonedParts(event.startAt, tz);
  const dateClampedToToday = startParts.date > today;
  const date = dateClampedToToday ? today : startParts.date;

  const blocks: string[] = [event.title.trim()];
  if (event.description?.trim()) {
    blocks.push(event.description.trim());
  }
  if (event.location?.trim()) {
    blocks.push(`Lokasi: ${event.location.trim()}`);
  }
  const description = blocks.join('\n\n');

  const availableSet = new Set(availableTagIds);
  const tagIds = event.tags
    .map((t) => t.id)
    .filter((id) => availableSet.has(id))
    .slice(0, MAX_TAGS_PER_LOG);

  return {
    date,
    description,
    tagIds,
    sourceEventId: event.id,
    sourceEventTitle: event.title,
    dateClampedToToday,
  };
}
