import { BadRequestException, HttpStatus } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorCode } from '@daydone/shared';
import { DomainException } from '../common/errors/domain.exception.js';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ScheduleService } from './schedule.service.js';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const EVENT_ID = '22222222-2222-4222-8222-222222222222';
const TAG_A_ID = '33333333-3333-4333-8333-333333333333';
const TAG_B_ID = '44444444-4444-4444-8444-444444444444';
const FOREIGN_TAG_ID = '55555555-5555-4555-8555-555555555555';

const START = new Date('2026-11-10T02:00:00.000Z');
const END = new Date('2026-11-10T03:00:00.000Z');
const CREATED = new Date('2026-11-01T01:00:00.000Z');

function eventRow(overrides: Record<string, unknown> = {}) {
  return {
    id: EVENT_ID,
    userId: USER_ID,
    title: 'Daily Standup',
    description: 'Review sprint',
    location: 'Ruang Rapat 2',
    startAt: START,
    endAt: END,
    timezone: 'Asia/Jakarta',
    allDay: false,
    status: 'SCHEDULED',
    reminderMinutes: 15,
    createdAt: CREATED,
    updatedAt: CREATED,
    tags: [],
    ...overrides,
  };
}

function p2003() {
  return new Prisma.PrismaClientKnownRequestError('fk error', {
    code: 'P2003',
    clientVersion: 'test',
  });
}

async function expectDomainError(
  promise: Promise<unknown>,
  status: HttpStatus,
  code: ErrorCode,
): Promise<void> {
  const error: unknown = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(DomainException);
  if (error instanceof DomainException) {
    expect(error.getStatus()).toBe(status);
    expect(error.code).toBe(code);
  }
}

describe('ScheduleService', () => {
  let tx: {
    tag: { findMany: ReturnType<typeof vi.fn> };
    scheduleEvent: {
      create: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
    };
    scheduleEventTag: {
      deleteMany: ReturnType<typeof vi.fn>;
      createMany: ReturnType<typeof vi.fn>;
    };
  };

  let prisma: {
    scheduleEvent: {
      findMany: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
      deleteMany: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };

  let service: ScheduleService;

  beforeEach(() => {
    tx = {
      tag: { findMany: vi.fn().mockResolvedValue([]) },
      scheduleEvent: {
        create: vi.fn().mockResolvedValue(eventRow()),
        findFirst: vi.fn().mockResolvedValue(eventRow()),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      scheduleEventTag: {
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
        createMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
    };

    prisma = {
      scheduleEvent: {
        findMany: vi.fn().mockResolvedValue([]),
        findFirst: vi.fn().mockResolvedValue(eventRow()),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: vi.fn(async (fn: (client: unknown) => unknown) => fn(tx)),
    };

    service = new ScheduleService(prisma as unknown as PrismaService);
  });

  describe('findAll (overlap, filter, deterministic order)', () => {
    it('memakai semantik overlap startAt < to & endAt > from dan urutan deterministik', async () => {
      prisma.scheduleEvent.findMany.mockResolvedValue([eventRow()]);

      const from = '2026-11-01T00:00:00+07:00';
      const to = '2026-11-30T23:59:59+07:00';
      const result = await service.findAll(USER_ID, {
        from,
        to,
        status: 'SCHEDULED',
        tagId: TAG_A_ID,
      });

      expect(prisma.scheduleEvent.findMany).toHaveBeenCalledWith({
        where: {
          userId: USER_ID,
          startAt: { lt: new Date(to) },
          endAt: { gt: new Date(from) },
          status: 'SCHEDULED',
          tags: { some: { tagId: TAG_A_ID } },
        },
        orderBy: [{ startAt: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
        include: {
          tags: {
            orderBy: { tag: { name: 'asc' } },
            include: {
              tag: {
                select: { id: true, name: true, slug: true, color: true },
              },
            },
          },
        },
      });
      expect(result).toHaveLength(1);
      expect(result[0]?.id).toBe(EVENT_ID);
      expect('userId' in (result[0] as object)).toBe(false);
    });
  });

  describe('findOne', () => {
    it('melempar 404 SCHEDULE_EVENT_NOT_FOUND bila tidak ditemukan atau milik user lain', async () => {
      prisma.scheduleEvent.findFirst.mockResolvedValue(null);

      await expectDomainError(
        service.findOne(USER_ID, EVENT_ID),
        HttpStatus.NOT_FOUND,
        ErrorCode.SCHEDULE_EVENT_NOT_FOUND,
      );
    });
  });

  describe('create', () => {
    const baseDto = {
      title: 'Daily Standup',
      startAt: '2026-11-10T09:00:00+07:00',
      endAt: '2026-11-10T10:00:00+07:00',
      timezone: 'Asia/Jakarta',
      allDay: false,
      tagIds: [] as string[],
    };

    it('membuat jadwal tanpa tag tanpa query tabel tag', async () => {
      const result = await service.create(USER_ID, baseDto);

      expect(tx.tag.findMany).not.toHaveBeenCalled();
      expect(tx.scheduleEvent.create).toHaveBeenCalledTimes(1);
      expect(result.startAt).toBe(START.toISOString());
      expect(result.endAt).toBe(END.toISOString());
      expect(result.tags).toEqual([]);
    });

    it('membuat jadwal dengan tag dan mengembalikan tag terurut nama menaik', async () => {
      tx.tag.findMany.mockResolvedValue([{ id: TAG_A_ID }, { id: TAG_B_ID }]);
      tx.scheduleEvent.create.mockResolvedValue(
        eventRow({
          tags: [
            { tag: { id: TAG_B_ID, name: 'Rapat', slug: 'rapat', color: 'sky' } },
            { tag: { id: TAG_A_ID, name: 'Backend', slug: 'backend', color: 'amber' } },
          ],
        }),
      );

      const result = await service.create(USER_ID, {
        ...baseDto,
        tagIds: [TAG_A_ID, TAG_B_ID],
      });

      expect(tx.tag.findMany).toHaveBeenCalledWith({
        where: { userId: USER_ID, id: { in: [TAG_A_ID, TAG_B_ID] } },
        select: { id: true },
      });
      expect(result.tags.map((t) => t.name)).toEqual(['Backend', 'Rapat']);
    });

    it('menolak tag milik pengguna lain dengan 404 SCHEDULE_TAG_NOT_FOUND tanpa menyimpan jadwal', async () => {
      tx.tag.findMany.mockResolvedValue([{ id: TAG_A_ID }]);

      await expectDomainError(
        service.create(USER_ID, {
          ...baseDto,
          tagIds: [TAG_A_ID, FOREIGN_TAG_ID],
        }),
        HttpStatus.NOT_FOUND,
        ErrorCode.SCHEDULE_TAG_NOT_FOUND,
      );

      expect(tx.scheduleEvent.create).not.toHaveBeenCalled();
    });

    it('memetakan Prisma P2003 ke 404 SCHEDULE_TAG_NOT_FOUND', async () => {
      tx.tag.findMany.mockResolvedValue([{ id: TAG_A_ID }]);
      tx.scheduleEvent.create.mockRejectedValue(p2003());

      await expectDomainError(
        service.create(USER_ID, { ...baseDto, tagIds: [TAG_A_ID] }),
        HttpStatus.NOT_FOUND,
        ErrorCode.SCHEDULE_TAG_NOT_FOUND,
      );
    });
  });

  describe('update', () => {
    it('melempar 404 SCHEDULE_EVENT_NOT_FOUND bila jadwal milik user lain', async () => {
      tx.scheduleEvent.findFirst.mockResolvedValue(null);

      await expectDomainError(
        service.update(USER_ID, EVENT_ID, { title: 'Ubah' }),
        HttpStatus.NOT_FOUND,
        ErrorCode.SCHEDULE_EVENT_NOT_FOUND,
      );
      expect(tx.scheduleEvent.updateMany).not.toHaveBeenCalled();
    });

    it('menolak update parsial bila endAt baru <= startAt tersimpan', async () => {
      tx.scheduleEvent.findFirst.mockResolvedValueOnce({
        id: EVENT_ID,
        startAt: START,
        endAt: END,
      });

      await expect(
        service.update(USER_ID, EVENT_ID, {
          endAt: '2026-11-10T01:30:00.000Z',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(tx.scheduleEvent.updateMany).not.toHaveBeenCalled();
    });

    it('menolak update parsial bila durasi gabungan > 31 hari', async () => {
      tx.scheduleEvent.findFirst.mockResolvedValueOnce({
        id: EVENT_ID,
        startAt: START,
        endAt: END,
      });

      await expect(
        service.update(USER_ID, EVENT_ID, {
          endAt: '2026-12-20T02:00:00.000Z',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(tx.scheduleEvent.updateMany).not.toHaveBeenCalled();
    });

    it('mengganti seluruh relasi tag saat tagIds dikirim dan menghapus semua saat []', async () => {
      tx.scheduleEvent.findFirst
        .mockResolvedValueOnce({ id: EVENT_ID, startAt: START, endAt: END })
        .mockResolvedValueOnce(
          eventRow({
            tags: [
              { tag: { id: TAG_B_ID, name: 'Rapat', slug: 'rapat', color: 'sky' } },
            ],
          }),
        );
      tx.tag.findMany.mockResolvedValue([{ id: TAG_B_ID }]);

      const updated = await service.update(USER_ID, EVENT_ID, {
        tagIds: [TAG_B_ID],
      });

      expect(tx.scheduleEventTag.deleteMany).toHaveBeenCalledWith({
        where: { scheduleEventId: EVENT_ID },
      });
      expect(tx.scheduleEventTag.createMany).toHaveBeenCalledWith({
        data: [{ scheduleEventId: EVENT_ID, tagId: TAG_B_ID }],
      });
      expect(updated.tags).toHaveLength(1);

      // Uji pengosongan tag dengan array kosong []
      tx.scheduleEventTag.deleteMany.mockClear();
      tx.scheduleEventTag.createMany.mockClear();
      tx.scheduleEvent.findFirst
        .mockResolvedValueOnce({ id: EVENT_ID, startAt: START, endAt: END })
        .mockResolvedValueOnce(eventRow({ tags: [] }));

      const cleared = await service.update(USER_ID, EVENT_ID, { tagIds: [] });

      expect(tx.scheduleEventTag.deleteMany).toHaveBeenCalledWith({
        where: { scheduleEventId: EVENT_ID },
      });
      expect(tx.scheduleEventTag.createMany).not.toHaveBeenCalled();
      expect(cleared.tags).toEqual([]);
    });

    it('menolak tag asing saat update tanpa mengubah data jadwal atau pivot', async () => {
      tx.scheduleEvent.findFirst.mockResolvedValueOnce({
        id: EVENT_ID,
        startAt: START,
        endAt: END,
      });
      tx.tag.findMany.mockResolvedValue([]);

      await expectDomainError(
        service.update(USER_ID, EVENT_ID, {
          title: 'Tidak Boleh Tersimpan',
          tagIds: [FOREIGN_TAG_ID],
        }),
        HttpStatus.NOT_FOUND,
        ErrorCode.SCHEDULE_TAG_NOT_FOUND,
      );

      expect(tx.scheduleEvent.updateMany).not.toHaveBeenCalled();
      expect(tx.scheduleEventTag.deleteMany).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('mengubah status jadwal dan mengembalikan data terbaru', async () => {
      prisma.scheduleEvent.findFirst.mockResolvedValue(
        eventRow({ status: 'DONE' }),
      );

      const result = await service.updateStatus(USER_ID, EVENT_ID, {
        status: 'DONE',
      });

      expect(prisma.scheduleEvent.updateMany).toHaveBeenCalledWith({
        where: { id: EVENT_ID, userId: USER_ID },
        data: { status: 'DONE' },
      });
      expect(result.status).toBe('DONE');
    });

    it('melempar 404 SCHEDULE_EVENT_NOT_FOUND bila jadwal tidak ditemukan', async () => {
      prisma.scheduleEvent.updateMany.mockResolvedValue({ count: 0 });

      await expectDomainError(
        service.updateStatus(USER_ID, EVENT_ID, { status: 'CANCELLED' }),
        HttpStatus.NOT_FOUND,
        ErrorCode.SCHEDULE_EVENT_NOT_FOUND,
      );
    });
  });

  describe('remove', () => {
    it('menghapus jadwal ter-scope userId', async () => {
      await service.remove(USER_ID, EVENT_ID);

      expect(prisma.scheduleEvent.deleteMany).toHaveBeenCalledWith({
        where: { id: EVENT_ID, userId: USER_ID },
      });
    });

    it('melempar 404 SCHEDULE_EVENT_NOT_FOUND bila jadwal milik user lain', async () => {
      prisma.scheduleEvent.deleteMany.mockResolvedValue({ count: 0 });

      await expectDomainError(
        service.remove(USER_ID, EVENT_ID),
        HttpStatus.NOT_FOUND,
        ErrorCode.SCHEDULE_EVENT_NOT_FOUND,
      );
    });
  });
});