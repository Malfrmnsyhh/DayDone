import { HttpStatus } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DomainException } from '../common/errors/domain.exception.js';
import { ErrorCode } from '../common/errors/error-codes.js';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { TagsService } from './tags.service.js';

const userId = '11111111-1111-4111-8111-111111111111';
const tagId = '22222222-2222-4222-8222-222222222222';
const now = new Date('2026-11-02T08:00:00.000Z');

function tagRow(overrides: Record<string, unknown> = {}) {
  return {
    id: tagId,
    userId,
    name: 'Fix Bug',
    slug: 'fix-bug',
    color: 'amber',
    keywords: ['fix', 'bug'],
    createdAt: now,
    updatedAt: now,
    _count: { logEntries: 3 },
    ...overrides,
  };
}

function p2002() {
  return new Prisma.PrismaClientKnownRequestError('dup', {
    code: 'P2002',
    clientVersion: 'test',
  });
}

async function expectDomainError(
  promise: Promise<unknown>,
  status: HttpStatus,
  code: ErrorCode,
) {
  const error = await promise.catch((e) => e);
  expect(error).toBeInstanceOf(DomainException);
  expect(error.getStatus()).toBe(status);
  expect(error.code).toBe(code);
}

describe('TagsService (findAll, create)', () => {
  let prisma: any;
  let tx: any;
  let service: TagsService;

  beforeEach(() => {
    tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      tag: {
        count: vi.fn().mockResolvedValue(0),
        create: vi.fn().mockResolvedValue(tagRow()),
      },
    };
    prisma = {
      tag: { findMany: vi.fn() },
      $transaction: vi.fn(async (fn: (t: unknown) => unknown) => fn(tx)),
    };
    service = new TagsService(prisma as PrismaService);
  });

  it('findAll: scope userId, urut nama, memetakan logCount & ISO date', async () => {
    prisma.tag.findMany.mockResolvedValue([tagRow()]);

    const result = await service.findAll(userId);

    expect(prisma.tag.findMany).toHaveBeenCalledWith({
      where: { userId },
      orderBy: { name: 'asc' },
      include: { _count: { select: { logEntries: true } } },
    });
    expect(result).toEqual([
      {
        id: tagId,
        name: 'Fix Bug',
        slug: 'fix-bug',
        color: 'amber',
        keywords: ['fix', 'bug'],
        logCount: 3,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      },
    ]);
  });

  it('create: slug ternormalisasi, nama di-trim, keywords dinormalkan', async () => {
    const result = await service.create(userId, {
      name: '  Fix  Bug ',
      color: 'amber',
      keywords: ['Fix', ' fix ', 'Perbaiki  Bug'],
    });

    expect(tx.tag.create.mock.calls[0][0].data).toEqual({
      userId,
      name: 'Fix  Bug',
      slug: 'fix-bug',
      color: 'amber',
      keywords: ['fix', 'perbaiki bug'],
    });
    expect(result.id).toBe(tagId);
  });

  it('create: mengunci baris user (FOR UPDATE) sebelum menghitung batas', async () => {
    await service.create(userId, { name: 'Docs', color: 'sky', keywords: [] });
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.tag.count.mock.invocationCallOrder[0],
    );
  });

  it('create: 409 TAG_LIMIT_REACHED saat user sudah punya 30 tag', async () => {
    tx.tag.count.mockResolvedValue(30);
    await expectDomainError(
      service.create(userId, { name: 'Baru', color: 'sky', keywords: [] }),
      HttpStatus.CONFLICT,
      ErrorCode.TAG_LIMIT_REACHED,
    );
    expect(tx.tag.create).not.toHaveBeenCalled();
  });

  it('create: tag ke-30 masih boleh dibuat', async () => {
    tx.tag.count.mockResolvedValue(29);
    await expect(
      service.create(userId, { name: 'Ke30', color: 'sky', keywords: [] }),
    ).resolves.toBeDefined();
  });

  it('create: 409 TAG_NAME_CONFLICT saat slug duplikat (P2002)', async () => {
    tx.tag.create.mockRejectedValue(p2002());
    await expectDomainError(
      service.create(userId, { name: 'Fix Bug', color: 'amber', keywords: [] }),
      HttpStatus.CONFLICT,
      ErrorCode.TAG_NAME_CONFLICT,
    );
  });

  it('create: error lain diteruskan apa adanya', async () => {
    tx.tag.create.mockRejectedValue(new Error('db down'));
    await expect(
      service.create(userId, { name: 'X', color: 'sky', keywords: [] }),
    ).rejects.toThrow('db down');
  });
});
