import type { ScheduleEvent } from '@daydone/shared';
import { describe, expect, it } from 'vitest';
import {
  buildLogbookDraftFromSchedule,
  detectScheduleConflicts,
  groupSegmentsByDate,
  isAllDayOrMultiDayEvent,
  layoutOverlappingTimedSegments,
  MIN_EVENT_CARD_HEIGHT_PX,
  pickTodayScheduleHighlights,
  segmentEventByDays,
  WEEK_HOUR_HEIGHT_PX,
} from './schedule-layout.js';

function makeEvent(overrides: Partial<ScheduleEvent> = {}): ScheduleEvent {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Daily Standup',
    description: 'Bahas progres backend',
    location: 'Google Meet',
    startAt: '2027-01-05T09:00:00+07:00',
    endAt: '2027-01-05T10:00:00+07:00',
    timezone: 'Asia/Jakarta',
    allDay: false,
    status: 'SCHEDULED',
    reminderMinutes: 15,
    tags: [],
    createdAt: '2027-01-01T00:00:00.000Z',
    updatedAt: '2027-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('schedule-layout pure utilities', () => {
  describe('isAllDayOrMultiDayEvent & segmentEventByDays', () => {
    it('mengenali jadwal tunggal, batas tengah malam, all-day, dan multi-hari secara tepat', () => {
      const regular = makeEvent();
      const endsAtMidnight = makeEvent({
        startAt: '2027-01-05T22:00:00+07:00',
        endAt: '2027-01-06T00:00:00+07:00',
      });
      const overnight = makeEvent({
        startAt: '2027-01-05T22:00:00+07:00',
        endAt: '2027-01-06T02:00:00+07:00',
      });
      const allDay = makeEvent({
        startAt: '2027-01-05T00:00:00+07:00',
        endAt: '2027-01-06T00:00:00+07:00',
        allDay: true,
      });

      expect(isAllDayOrMultiDayEvent(regular, 'Asia/Jakarta')).toBe(false);
      expect(isAllDayOrMultiDayEvent(endsAtMidnight, 'Asia/Jakarta')).toBe(false);
      expect(isAllDayOrMultiDayEvent(overnight, 'Asia/Jakarta')).toBe(true);
      expect(isAllDayOrMultiDayEvent(allDay, 'Asia/Jakarta')).toBe(true);
    });

    it('memotong jadwal multi-hari ke segmen hari yang tampil dan tidak membocorkan jadwal all-day ke hari berikutnya', () => {
      const visibleDates = ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07'];

      const multiDay = makeEvent({
        id: 'multi-1',
        title: 'Hackathon',
        startAt: '2027-01-03T10:00:00+07:00', // mulai sebelum visibleDates
        endAt: '2027-01-06T15:00:00+07:00',
      });

      const segs = segmentEventByDays(multiDay, visibleDates, 'Asia/Jakarta');
      expect(segs.map((s) => s.date)).toEqual([
        '2027-01-04',
        '2027-01-05',
        '2027-01-06',
      ]);
      expect(segs[0]?.startsBeforeDay).toBe(true);
      expect(segs[0]?.endsAfterDay).toBe(true);
      expect(segs[2]?.endsAfterDay).toBe(false);
      expect(segs[2]?.isAllDayBanner).toBe(true);

      // All-day satu hari (5 Jan 00:00 -> 6 Jan 00:00) hanya muncul pada 5 Jan
      const singleAllDay = makeEvent({
        id: 'allday-1',
        startAt: '2027-01-05T00:00:00+07:00',
        endAt: '2027-01-06T00:00:00+07:00',
        allDay: true,
      });
      const allDaySegs = segmentEventByDays(singleAllDay, visibleDates, 'Asia/Jakarta');
      expect(allDaySegs.map((s) => s.date)).toEqual(['2027-01-05']);
    });
  });

  describe('layoutOverlappingTimedSegments', () => {
    it('menghitung posisi top/height dan membagi kolom berdampingan untuk jadwal yang tumpang tindih', () => {
      const visible = ['2027-01-05'];
      const events = [
        makeEvent({
          id: 'ev-a',
          startAt: '2027-01-05T09:00:00+07:00',
          endAt: '2027-01-05T11:00:00+07:00',
        }),
        makeEvent({
          id: 'ev-b',
          startAt: '2027-01-05T09:30:00+07:00',
          endAt: '2027-01-05T10:30:00+07:00',
        }),
        makeEvent({
          id: 'ev-c',
          startAt: '2027-01-05T10:30:00+07:00',
          endAt: '2027-01-05T11:00:00+07:00', // tepat setelah ev-b -> bisa memakai ulang kolom ev-b!
        }),
        makeEvent({
          id: 'ev-d',
          startAt: '2027-01-05T14:00:00+07:00',
          endAt: '2027-01-05T14:15:00+07:00', // cluster terpisah & singkat -> min height
        }),
      ];

      const byDate = groupSegmentsByDate(events, visible, 'Asia/Jakarta');
      const positioned = layoutOverlappingTimedSegments(
        byDate.get('2027-01-05') ?? [],
        WEEK_HOUR_HEIGHT_PX,
      );

      const byId = new Map(positioned.map((p) => [p.event.id, p]));

      // Cluster pertama (ev-a, ev-b, ev-c) memakai tepat 2 kolom (ev-c reuse kolom 1 milik ev-b)
      expect(byId.get('ev-a')).toMatchObject({
        column: 0,
        totalColumns: 2,
        leftPercent: 0,
        widthPercent: 50,
        topPx: 9 * WEEK_HOUR_HEIGHT_PX,
        heightPx: 2 * WEEK_HOUR_HEIGHT_PX,
      });
      expect(byId.get('ev-b')).toMatchObject({
        column: 1,
        totalColumns: 2,
        leftPercent: 50,
        widthPercent: 50,
        topPx: 9.5 * WEEK_HOUR_HEIGHT_PX,
      });
      expect(byId.get('ev-c')).toMatchObject({
        column: 1,
        totalColumns: 2,
        leftPercent: 50,
        widthPercent: 50,
      });

      // Cluster kedua (ev-d) penuh 100% lebar dengan tinggi minimal
      expect(byId.get('ev-d')).toMatchObject({
        column: 0,
        totalColumns: 1,
        leftPercent: 0,
        widthPercent: 100,
        heightPx: MIN_EVENT_CARD_HEIGHT_PX,
      });
    });
  });

  describe('detectScheduleConflicts', () => {
    it('mendeteksi overlap aktif, mengabaikan diri sendiri saat edit, dan tidak menganggap CANCELLED sebagai konflik', () => {
      const existing = [
        makeEvent({
          id: 'ev-active',
          title: 'Rapat Sprint',
          startAt: '2027-01-05T09:00:00+07:00',
          endAt: '2027-01-05T10:00:00+07:00',
          status: 'SCHEDULED',
        }),
        makeEvent({
          id: 'ev-cancelled',
          title: 'Rapat Batal',
          startAt: '2027-01-05T09:00:00+07:00',
          endAt: '2027-01-05T10:00:00+07:00',
          status: 'CANCELLED',
        }),
        makeEvent({
          id: 'ev-adjacent',
          title: 'Tepat Setelahnya',
          startAt: '2027-01-05T10:00:00+07:00',
          endAt: '2027-01-05T11:00:00+07:00',
          status: 'SCHEDULED',
        }),
      ];

      const conflicts = detectScheduleConflicts(
        {
          startAt: '2027-01-05T09:30:00+07:00',
          endAt: '2027-01-05T10:00:00+07:00',
        },
        existing,
      );
      expect(conflicts.map((c) => c.id)).toEqual(['ev-active']);

      // Saat mengedit ev-active sendiri -> tidak konflik dengan diri sendiri
      const selfEdit = detectScheduleConflicts(
        {
          startAt: '2027-01-05T09:30:00+07:00',
          endAt: '2027-01-05T10:00:00+07:00',
          excludeEventId: 'ev-active',
        },
        existing,
      );
      expect(selfEdit).toEqual([]);
    });
  });

  describe('pickTodayScheduleHighlights & buildLogbookDraftFromSchedule', () => {
    it('memprioritaskan jadwal berlangsung/berikutnya dengan batas maks. 3 item untuk Beranda', () => {
      const events = [
        makeEvent({
          id: 'e1',
          startAt: '2027-01-05T08:00:00+07:00',
          endAt: '2027-01-05T09:00:00+07:00',
          status: 'DONE',
        }),
        makeEvent({
          id: 'e2',
          startAt: '2027-01-05T09:30:00+07:00',
          endAt: '2027-01-05T10:30:00+07:00',
          status: 'SCHEDULED',
        }),
        makeEvent({
          id: 'e3',
          startAt: '2027-01-05T13:00:00+07:00',
          endAt: '2027-01-05T14:00:00+07:00',
          status: 'SCHEDULED',
        }),
        makeEvent({
          id: 'e4',
          startAt: '2027-01-05T15:00:00+07:00',
          endAt: '2027-01-05T16:00:00+07:00',
          status: 'SCHEDULED',
        }),
      ];

      const { items, totalCount } = pickTodayScheduleHighlights(
        events,
        '2027-01-05T10:00:00+07:00',
        3,
      );

      expect(totalCount).toBe(4);
      expect(items).toHaveLength(3);
      expect(items[0]?.event.id).toBe('e2');
      expect(items[0]?.isOngoing).toBe(true);
      expect(items[1]?.event.id).toBe('e3');
    });

    it('menyiapkan draft logbook dengan tanggal sesuai timezone jadwal, deskripsi rapi, dan hanya tag yang masih tersedia (maks. 5)', () => {
      const doneEvent = makeEvent({
        status: 'DONE',
        title: 'Deploy API v2',
        description: 'Migrasi DB dan smoke test endpoint.',
        location: 'Ruang Server',
        startAt: '2027-01-05T09:00:00+07:00',
        endAt: '2027-01-05T10:00:00+07:00',
        tags: [
          { id: 't1', name: 'Backend', slug: 'backend', color: 'amber' },
          { id: 't-deleted', name: 'Lama', slug: 'lama', color: 'sky' },
          { id: 't2', name: 'Rilis', slug: 'rilis', color: 'emerald' },
        ],
      });

      const draft = buildLogbookDraftFromSchedule(
        doneEvent,
        ['t1', 't2'],
        '2027-01-06',
      );

      expect(draft).toEqual({
        date: '2027-01-05',
        description:
          'Deploy API v2\n\nMigrasi DB dan smoke test endpoint.\n\nLokasi: Ruang Server',
        tagIds: ['t1', 't2'],
        sourceEventId: doneEvent.id,
        sourceEventTitle: 'Deploy API v2',
        dateClampedToToday: false,
      });
    });
  });
});
