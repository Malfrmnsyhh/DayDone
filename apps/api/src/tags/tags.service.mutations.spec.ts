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

describe('TagsService (update, remove, helper log)', () => {
  let prisma: any;
  let service: TagsService;

  beforeEach(() => {
    prisma = {
      tag: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        updateMany: vi.fn(),
        deleteMany: vi.fn(),
      },
    };
    service = new TagsService(prisma as PrismaService);
  });

  it('update: scope { id, userId }; ganti nama menghitung ulang slug', async () => {
    prisma.tag.updateMany.mockResolvedValue({ count: 1 });
    prisma.tag.findFirst.mockResolvedValue(
      tagRow({ name: 'Bug Fix', slug: 'bug-fix' }),
    );

    const result = await service.update(userId, tagId, { name: 'Bug Fix' });

    expect(prisma.tag.updateMany).toHaveBeenCalledWith({
      where: { id: tagId, userId },
      data: { name: 'Bug Fix', slug: 'bug-fix' },
    });
    expect(result.slug).toBe('bug-fix');
  });

  it('update: hanya field yang dikirim yang diubah', async () => {
    prisma.tag.updateMany.mockResolvedValue({ count: 1 });
    prisma.tag.findFirst.mockResolvedValue(tagRow());

    await service.update(userId, tagId, {
      color: 'lilac',
      keywords: ['A  B', 'a b'],
    });

    expect(prisma.tag.updateMany.mock.calls[0][0].data).toEqual({
      color: 'lilac',
      keywords: ['a b'],
    });
  });

  it('update: 404 TAG_NOT_FOUND bila bukan milik user (anti-IDOR)', async () => {
    prisma.tag.updateMany.mockResolvedValue({ count: 0 });
    await expectDomainError(
      service.update(userId, tagId, { color: 'sky' }),
      HttpStatus.NOT_FOUND,
      ErrorCode.TAG_NOT_FOUND,
    );
    expect(prisma.tag.findFirst).not.toHaveBeenCalled();
  });

  it('update: 409 TAG_NAME_CONFLICT saat nama baru bentrok (P2002)', async () => {
    prisma.tag.updateMany.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('dup', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );
    await expectDomainError(
      service.update(userId, tagId, { name: 'Meeting' }),
      HttpStatus.CONFLICT,
      ErrorCode.TAG_NAME_CONFLICT,
    );
  });

  it('remove: deleteMany ter-scope { id, userId }', async () => {
    prisma.tag.deleteMany.mockResolvedValue({ count: 1 });
    await expect(service.remove(userId, tagId)).resolves.toBeUndefined();
    expect(prisma.tag.deleteMany).toHaveBeenCalledWith({
      where: { id: tagId, userId },
    });
  });

  it('remove: 404 TAG_NOT_FOUND bila tidak ada/milik user lain', async () => {
    prisma.tag.deleteMany.mockResolvedValue({ count: 0 });
    await expectDomainError(
      service.remove(userId, tagId),
      HttpStatus.NOT_FOUND,
      ErrorCode.TAG_NOT_FOUND,
    );
  });

  it('assertOwnedTagIds: daftar kosong tidak query DB', async () => {
    await expect(service.assertOwnedTagIds(userId, [])).resolves.toEqual([]);
    expect(prisma.tag.findMany).not.toHaveBeenCalled();
  });

  it('assertOwnedTagIds: mengembalikan ID unik bila seluruhnya milik user', async () => {
    prisma.tag.findMany.mockResolvedValue([{ id: tagId }]);
    await expect(
      service.assertOwnedTagIds(userId, [tagId, tagId]),
    ).resolves.toEqual([tagId]);
    expect(prisma.tag.findMany).toHaveBeenCalledWith({
      where: { userId, id: { in: [tagId] } },
      select: { id: true },
    });
  });

  it('assertOwnedTagIds: 404 TAG_NOT_FOUND bila ada ID bukan milik user', async () => {
    prisma.tag.findMany.mockResolvedValue([]);
    await expectDomainError(
      service.assertOwnedTagIds(userId, [tagId]),
      HttpStatus.NOT_FOUND,
      ErrorCode.TAG_NOT_FOUND,
    );
  });

  it('findAutoTagIds: mencocokkan deskripsi dengan tag milik user saja', async () => {
    prisma.tag.findMany.mockResolvedValue([
      { id: 'a', name: 'Fix Bug', slug: 'fix-bug', keywords: ['fix'] },
      { id: 'b', name: 'Meeting', slug: 'meeting', keywords: ['rapat'] },
    ]);

    const ids = await service.findAutoTagIds(userId, 'Rapat pagi lalu fix login');

    expect(prisma.tag.findMany).toHaveBeenCalledWith({
      where: { userId },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, keywords: true },
    });
    expect(ids).toEqual(['b', 'a']);
  });

  it('findAutoTagIds: tanpa tag user menghasilkan daftar kosong', async () => {
    prisma.tag.findMany.mockResolvedValue([]);
    await expect(service.findAutoTagIds(userId, 'fix bug')).resolves.toEqual([]);
  });
});
