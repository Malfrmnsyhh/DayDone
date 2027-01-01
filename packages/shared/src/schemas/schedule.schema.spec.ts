import { describe, expect, it } from 'vitest';
import {
  createScheduleEventSchema,
  listScheduleEventsQuerySchema,
  updateScheduleEventSchema,
  updateScheduleEventStatusSchema,
} from './schedule.schema.js';

const TAG_ID_1 = '11111111-1111-4111-8111-111111111111';
const TAG_ID_2 = '22222222-2222-4222-8222-222222222222';

function makeUuid(n: number): string {
  const hex = n.toString(16).padStart(12, '0');
  return `00000000-0000-4000-8000-${hex}`;
}

describe('schedule Zod schemas', () => {
  describe('createScheduleEventSchema', () => {
    const validBase = {
      title: '  Daily Standup  ',
      startAt: '2026-11-10T09:00:00+07:00',
      endAt: '2026-11-10T10:00:00+07:00',
    };

    it('menerima payload minimal dengan default timezone Asia/Jakarta, allDay false, dan tagIds []', () => {
      const parsed = createScheduleEventSchema.parse(validBase);

      expect(parsed).toEqual({
        title: 'Daily Standup',
        startAt: '2026-11-10T09:00:00+07:00',
        endAt: '2026-11-10T10:00:00+07:00',
        timezone: 'Asia/Jakarta',
        allDay: false,
        tagIds: [],
      });
    });

    it('menormalkan description/location kosong menjadi null dan menerima batas valid', () => {
      const parsed = createScheduleEventSchema.parse({
        ...validBase,
        description: '   ',
        location: '',
        timezone: 'Asia/Makassar',
        allDay: true,
        tagIds: [TAG_ID_1, TAG_ID_2],
        reminderMinutes: 10_080,
      });

      expect(parsed.description).toBeNull();
      expect(parsed.location).toBeNull();
      expect(parsed.timezone).toBe('Asia/Makassar');
      expect(parsed.allDay).toBe(true);
      expect(parsed.tagIds).toEqual([TAG_ID_1, TAG_ID_2]);
      expect(parsed.reminderMinutes).toBe(10_080);
    });

    it('menolak endAt <= startAt (sama maupun lebih awal)', () => {
      const equal = createScheduleEventSchema.safeParse({
        ...validBase,
        endAt: validBase.startAt,
      });
      const earlier = createScheduleEventSchema.safeParse({
        ...validBase,
        endAt: '2026-11-10T08:30:00+07:00',
      });

      expect(equal.success).toBe(false);
      expect(earlier.success).toBe(false);
    });

    it('menerima durasi tepat 31 hari dan menolak durasi > 31 hari', () => {
      const exact31 = createScheduleEventSchema.safeParse({
        ...validBase,
        startAt: '2026-11-01T00:00:00Z',
        endAt: '2026-12-02T00:00:00Z', // 31 hari persis
      });
      const over31 = createScheduleEventSchema.safeParse({
        ...validBase,
        startAt: '2026-11-01T00:00:00Z',
        endAt: '2026-12-02T00:00:01Z', // 31 hari + 1 detik
      });

      expect(exact31.success).toBe(true);
      expect(over31.success).toBe(false);
    });

    it('menolak datetime tanpa offset/timezone yang jelas', () => {
      const res = createScheduleEventSchema.safeParse({
        ...validBase,
        startAt: '2026-11-10T09:00:00',
      });
      expect(res.success).toBe(false);
    });

    it('menolak nama timezone IANA tidak valid atau offset mentah', () => {
      for (const tz of ['Mars/Olympus', '+07:00', 'UTC+7', '']) {
        const res = createScheduleEventSchema.safeParse({
          ...validBase,
          timezone: tz,
        });
        expect(res.success).toBe(false);
      }
    });

    it('menolak tagIds duplikat, lebih dari 10 tag, dan UUID tidak valid', () => {
      const duplicate = createScheduleEventSchema.safeParse({
        ...validBase,
        tagIds: [TAG_ID_1, TAG_ID_1],
      });
      const tooMany = createScheduleEventSchema.safeParse({
        ...validBase,
        tagIds: Array.from({ length: 11 }, (_, i) => makeUuid(i + 1)),
      });
      const invalidUuid = createScheduleEventSchema.safeParse({
        ...validBase,
        tagIds: ['bukan-uuid'],
      });

      expect(duplicate.success).toBe(false);
      expect(tooMany.success).toBe(false);
      expect(invalidUuid.success).toBe(false);
    });

    it('menolak reminderMinutes negatif, pecahan, atau > 10.080 menit', () => {
      for (const val of [-1, 15.5, 10_081]) {
        const res = createScheduleEventSchema.safeParse({
          ...validBase,
          reminderMinutes: val,
        });
        expect(res.success).toBe(false);
      }
    });
  });

  describe('updateScheduleEventSchema', () => {
    it('menolak payload kosong {} karena minimal 1 field wajib diisi', () => {
      const res = updateScheduleEventSchema.safeParse({});
      expect(res.success).toBe(false);
    });

    it('menerima update parsial satu field dan menormalkan string kosong ke null', () => {
      const res = updateScheduleEventSchema.parse({
        location: '   ',
      });
      expect(res).toEqual({ location: null });
    });

    it('menerima hanya startAt atau hanya endAt (validasi pasangan final di service)', () => {
      const onlyStart = updateScheduleEventSchema.safeParse({
        startAt: '2026-11-10T08:00:00+07:00',
      });
      const onlyEnd = updateScheduleEventSchema.safeParse({
        endAt: '2026-11-10T11:00:00+07:00',
      });

      expect(onlyStart.success).toBe(true);
      expect(onlyEnd.success).toBe(true);
    });

    it('menolak pasangan startAt & endAt yang tidak valid bila keduanya dikirim', () => {
      const inverted = updateScheduleEventSchema.safeParse({
        startAt: '2026-11-10T10:00:00+07:00',
        endAt: '2026-11-10T09:00:00+07:00',
      });
      const tooLong = updateScheduleEventSchema.safeParse({
        startAt: '2026-11-01T00:00:00Z',
        endAt: '2026-12-03T00:00:00Z',
      });

      expect(inverted.success).toBe(false);
      expect(tooLong.success).toBe(false);
    });
  });

  describe('updateScheduleEventStatusSchema', () => {
    it('menerima SCHEDULED, DONE, CANCELLED dan menolak nilai lain', () => {
      for (const status of ['SCHEDULED', 'DONE', 'CANCELLED']) {
        expect(updateScheduleEventStatusSchema.safeParse({ status }).success).toBe(true);
      }

      expect(
        updateScheduleEventStatusSchema.safeParse({ status: 'CANCELED' }).success,
      ).toBe(false);
      expect(
        updateScheduleEventStatusSchema.safeParse({ status: 'PENDING' }).success,
      ).toBe(false);
    });
  });

  describe('listScheduleEventsQuerySchema', () => {
    it('menerima query rentang valid dengan filter status & tagId opsional', () => {
      const parsed = listScheduleEventsQuerySchema.parse({
        from: '2026-11-01T00:00:00+07:00',
        to: '2026-11-30T23:59:59+07:00',
        status: 'SCHEDULED',
        tagId: TAG_ID_1,
      });

      expect(parsed.status).toBe('SCHEDULED');
      expect(parsed.tagId).toBe(TAG_ID_1);
    });

    it('menolak from >= to dan menolak rentang > 62 hari (tepat 62 hari diterima)', () => {
      const equal = listScheduleEventsQuerySchema.safeParse({
        from: '2026-11-01T00:00:00Z',
        to: '2026-11-01T00:00:00Z',
      });
      const exact62 = listScheduleEventsQuerySchema.safeParse({
        from: '2026-11-01T00:00:00Z',
        to: '2027-01-02T00:00:00Z', // 62 hari persis
      });
      const over62 = listScheduleEventsQuerySchema.safeParse({
        from: '2026-11-01T00:00:00Z',
        to: '2027-01-02T00:00:01Z', // 62 hari + 1 detik
      });

      expect(equal.success).toBe(false);
      expect(exact62.success).toBe(true);
      expect(over62.success).toBe(false);
    });

    it('menolak tagId non-UUID', () => {
      const res = listScheduleEventsQuerySchema.safeParse({
        from: '2026-11-01T00:00:00Z',
        to: '2026-11-02T00:00:00Z',
        tagId: 'invalid-uuid',
      });
      expect(res.success).toBe(false);
    });
  });
});