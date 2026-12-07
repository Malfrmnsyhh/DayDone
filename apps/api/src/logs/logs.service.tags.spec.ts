import { HttpStatus, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DomainException } from '../common/errors/domain.exception.js';
import { ErrorCode } from '../common/errors/error-codes.js';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { LOG_TAGS_INCLUDE } from './logs.mapper.js';
import { LogsService } from './logs.service.js';

const userId = '11111111-1111-4111-8111-111111111111';
const logId = '22222222-2222-4222-8222-222222222222';
const TAG_A = '33333333-3333-4333-8333-333333333333';
const TAG_B = '44444444-4444-4444-8444-444444444444';

const logRow = {
  id: logId,
  userId,
  date: new Date('2026-11-02T00:00:00.000Z'),
  description: 'Fix bug login',
  createdAt: new Date('2026-11-02T08:00:00.000Z'),
  updatedAt: new Date('2026-11-02T08:00:00.000Z'),
  attachments: [],
  tags: [
    {
      tag: { id: TAG_A, name: 'Fix Bug', slug: 'fix-bug', color: 'amber' },
    },
  ],
};

describe('LogsService: integrasi tag', () => {
  let prisma: any;
  let tags: any;
  let service: LogsService;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({ driveStatus: 'CONNECTED' }),
      },
      logEntry: {
        create: vi.fn().mockResolvedValue(logRow),
        findFirst: vi.fn().mockResolvedValue(logRow),
        findMany: vi.fn().mockResolvedValue([]),
        count: vi.fn().mockResolvedValue(1),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      logEntryTag: {
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
        createMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: vi.fn(),
    };
    prisma.$transaction.mockImplementation(async (arg: unknown) =>
      typeof arg === 'function' ? arg(prisma) : Promise.all(arg as unknown[]),
    );
    tags = {
      findAutoTagIds: vi.fn().mockResolvedValue([TAG_A]),
      assertOwnedTagIds: vi.fn(async (_u: string, ids: string[]) => ids),
    };
    service = new LogsService(
      prisma as PrismaService,
      { buildAttachmentUrl: vi.fn() } as never,
      tags,
    );
  });

  describe('create', () => {
    it('tagIds tidak dikirim: auto-tag dari deskripsi lalu simpan relasi', async () => {
      const result = await service.create(userId, {
        date: '2026-11-02',
        description: 'Fix bug login',
      });

      expect(tags.findAutoTagIds).toHaveBeenCalledWith(userId, 'Fix bug login');
      expect(tags.assertOwnedTagIds).not.toHaveBeenCalled();
      const data = prisma.logEntry.create.mock.calls[0][0].data;
      expect(data.tags).toEqual({ create: [{ tagId: TAG_A }] });
      expect(prisma.logEntry.create.mock.calls[0][0].include.tags).toBe(
        LOG_TAGS_INCLUDE,
      );
      expect(result.tags).toEqual([
        { id: TAG_A, name: 'Fix Bug', slug: 'fix-bug', color: 'amber' },
      ]);
    });

    it('tagIds eksplisit: divalidasi kepemilikannya dan auto-tag tidak jalan', async () => {
      await service.create(userId, {
        date: '2026-11-02',
        description: 'Apa saja',
        tagIds: [TAG_B],
      });

      expect(tags.assertOwnedTagIds).toHaveBeenCalledWith(userId, [TAG_B]);
      expect(tags.findAutoTagIds).not.toHaveBeenCalled();
      expect(prisma.logEntry.create.mock.calls[0][0].data.tags).toEqual({
        create: [{ tagId: TAG_B }],
      });
    });

    it('tagIds [] : tanpa tag dan tanpa auto-tag', async () => {
      await service.create(userId, {
        date: '2026-11-02',
        description: 'Fix bug',
        tagIds: [],
      });

      expect(tags.findAutoTagIds).not.toHaveBeenCalled();
      expect(prisma.logEntry.create.mock.calls[0][0].data.tags).toBeUndefined();
    });

    it('tagIds milik user lain: error 404 dari validasi, logbook tidak dibuat', async () => {
      tags.assertOwnedTagIds.mockRejectedValue(
        new DomainException(
          HttpStatus.NOT_FOUND,
          'tag tidak ditemukan',
          ErrorCode.TAG_NOT_FOUND,
        ),
      );

      await expect(
        service.create(userId, {
          date: '2026-11-02',
          description: 'x',
          tagIds: [TAG_B],
        }),
      ).rejects.toMatchObject({ code: ErrorCode.TAG_NOT_FOUND });
      expect(prisma.logEntry.create).not.toHaveBeenCalled();
    });

    it('P2003 (tag terhapus di sela simpan) menjadi 404 TAG_NOT_FOUND', async () => {
      prisma.logEntry.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('fk', {
          code: 'P2003',
          clientVersion: 'test',
        }),
      );

      const error = await service
        .create(userId, { date: '2026-11-02', description: 'x', tagIds: [TAG_A] })
        .catch((e) => e);
      expect(error).toBeInstanceOf(DomainException);
      expect(error.getStatus()).toBe(HttpStatus.NOT_FOUND);
      expect(error.code).toBe(ErrorCode.TAG_NOT_FOUND);
    });
  });

  describe('update', () => {
    it('tagIds berisi: validasi kepemilikan lalu ganti relasi dalam satu transaksi', async () => {
      await service.update(userId, logId, { tagIds: [TAG_A, TAG_B] });

      expect(tags.assertOwnedTagIds).toHaveBeenCalledWith(userId, [TAG_A, TAG_B]);
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(prisma.logEntryTag.deleteMany).toHaveBeenCalledWith({
        where: { logEntryId: logId },
      });
      expect(prisma.logEntryTag.createMany).toHaveBeenCalledWith({
        data: [
          { logEntryId: logId, tagId: TAG_A },
          { logEntryId: logId, tagId: TAG_B },
        ],
      });
      // hanya tag yang berubah: kolom logbook tidak diupdate
      expect(prisma.logEntry.updateMany).not.toHaveBeenCalled();
    });

    it('tagIds [] tanpa autoTag: mengosongkan seluruh tag', async () => {
      await service.update(userId, logId, { tagIds: [] });

      expect(prisma.logEntryTag.deleteMany).toHaveBeenCalledTimes(1);
      expect(prisma.logEntryTag.createMany).not.toHaveBeenCalled();
      expect(tags.findAutoTagIds).not.toHaveBeenCalled();
    });

    it('autoTag true: hitung ulang dari deskripsi BARU bila ikut diubah', async () => {
      await service.update(userId, logId, {
        description: 'Rapat pagi',
        autoTag: true,
      });

      expect(tags.findAutoTagIds).toHaveBeenCalledWith(userId, 'Rapat pagi');
      expect(prisma.logEntry.updateMany).toHaveBeenCalledWith({
        where: { id: logId, userId },
        data: { description: 'Rapat pagi' },
      });
      expect(prisma.logEntryTag.createMany).toHaveBeenCalledTimes(1);
    });

    it('autoTag true tanpa deskripsi baru: memakai deskripsi tersimpan', async () => {
      prisma.logEntry.findFirst.mockResolvedValueOnce({
        description: 'Deskripsi lama fix bug',
      });

      await service.update(userId, logId, { autoTag: true });

      expect(tags.findAutoTagIds).toHaveBeenCalledWith(
        userId,
        'Deskripsi lama fix bug',
      );
    });

    it('autoTag true pada logbook yang tidak ada/milik user lain: 404', async () => {
      prisma.logEntry.findFirst.mockResolvedValueOnce(null);

      await expect(
        service.update(userId, logId, { autoTag: true }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('tanpa tagIds/autoTag: tag lama dipertahankan walau deskripsi berubah', async () => {
      await service.update(userId, logId, { description: 'Deskripsi baru' });

      expect(tags.findAutoTagIds).not.toHaveBeenCalled();
      expect(tags.assertOwnedTagIds).not.toHaveBeenCalled();
      expect(prisma.logEntryTag.deleteMany).not.toHaveBeenCalled();
      expect(prisma.logEntryTag.createMany).not.toHaveBeenCalled();
    });

    it('tagIds milik user lain: 404 sebelum transaksi dimulai', async () => {
      tags.assertOwnedTagIds.mockRejectedValue(
        new DomainException(
          HttpStatus.NOT_FOUND,
          'tag tidak ditemukan',
          ErrorCode.TAG_NOT_FOUND,
        ),
      );

      await expect(
        service.update(userId, logId, { tagIds: [TAG_B] }),
      ).rejects.toMatchObject({ code: ErrorCode.TAG_NOT_FOUND });
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('logbook tidak ditemukan saat hanya mengganti tag: 404 dan relasi tidak disentuh', async () => {
      prisma.logEntry.count = vi.fn().mockResolvedValue(0);

      await expect(
        service.update(userId, logId, { tagIds: [TAG_A] }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.logEntryTag.deleteMany).not.toHaveBeenCalled();
    });

    it('P2003 saat mengganti tag menjadi 404 TAG_NOT_FOUND', async () => {
      prisma.logEntryTag.createMany.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('fk', {
          code: 'P2003',
          clientVersion: 'test',
        }),
      );
      prisma.logEntry.count = vi.fn().mockResolvedValue(1);

      const error = await service
        .update(userId, logId, { tagIds: [TAG_A] })
        .catch((e) => e);
      expect(error.code).toBe(ErrorCode.TAG_NOT_FOUND);
      expect(error.getStatus()).toBe(HttpStatus.NOT_FOUND);
    });
  });

  describe('findAll dengan filter tagId', () => {
    it('menambahkan where.tags.some.tagId, tetap ter-scope userId dan kombinatif', async () => {
      await service.findAll(userId, {
        page: 2,
        limit: 10,
        search: 'login',
        from: '2026-11-01',
        to: '2026-11-30',
        tagId: TAG_A,
      });

      const where = prisma.logEntry.count.mock.calls[0][0].where;
      expect(where.userId).toBe(userId);
      expect(where.tags).toEqual({ some: { tagId: TAG_A } });
      expect(where.description).toEqual({ contains: 'login', mode: 'insensitive' });
      expect(where.date.gte).toEqual(new Date('2026-11-01T00:00:00.000Z'));
      expect(prisma.logEntry.findMany.mock.calls[0][0].skip).toBe(10);
      expect(prisma.logEntry.findMany.mock.calls[0][0].include.tags).toBe(
        LOG_TAGS_INCLUDE,
      );
    });

    it('tanpa tagId: tidak ada filter tags', async () => {
      await service.findAll(userId, { page: 1, limit: 20 });
      expect(prisma.logEntry.count.mock.calls[0][0].where.tags).toBeUndefined();
    });
  });
});