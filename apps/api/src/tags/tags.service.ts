import { HttpStatus, Injectable } from '@nestjs/common';
import {
  ErrorCode,
  MAX_TAGS_PER_LOG,
  MAX_TAGS_PER_USER,
  matchAutoTags,
  normalizeTagSlug,
  type CreateTagDto,
  type TagColor,
  type TagItem,
  type UpdateTagDto,
} from '@daydone/shared';
import { DomainException } from '../common/errors/domain.exception.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

interface TagEntityLike {
  id: string;
  name: string;
  slug: string;
  color: string;
  keywords: string[];
  createdAt: Date;
  updatedAt: Date;
  _count?: { logEntries: number };
}

function toTagItem(tag: TagEntityLike): TagItem {
  return {
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
    color: tag.color as TagColor,
    keywords: tag.keywords,
    logCount: tag._count?.logEntries ?? 0,
    createdAt: tag.createdAt.toISOString(),
    updatedAt: tag.updatedAt.toISOString(),
  };
}

function normalizeKeywords(keywords: readonly string[]): string[] {
  return [
    ...new Set(
      keywords
        .map((k) => k.trim().toLowerCase().replace(/\s+/g, ' '))
        .filter(Boolean),
    ),
  ];
}

@Injectable()
export class TagsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string): Promise<TagItem[]> {
    const tags = await this.prisma.tag.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
      include: { _count: { select: { logEntries: true } } },
    });
    return tags.map(toTagItem);
  }

  async create(userId: string, dto: CreateTagDto): Promise<TagItem> {
    const slug = normalizeTagSlug(dto.name);
    const keywords = normalizeKeywords(dto.keywords ?? []);

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        // Kunci baris user agar request paralel tidak menembus batas 30 tag.
        await tx.$queryRaw`SELECT id FROM "users" WHERE id = ${userId}::uuid FOR UPDATE`;

        const count = await tx.tag.count({ where: { userId } });
        if (count >= MAX_TAGS_PER_USER) {
          throw new DomainException(
            HttpStatus.CONFLICT,
            `Batas maksimal ${MAX_TAGS_PER_USER} tag telah tercapai`,
            ErrorCode.TAG_LIMIT_REACHED,
          );
        }

        return tx.tag.create({
          data: {
            userId,
            name: dto.name.trim(),
            slug,
            color: dto.color,
            keywords,
          },
          include: { _count: { select: { logEntries: true } } },
        });
      });

      return toTagItem(created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new DomainException(
          HttpStatus.CONFLICT,
          `Tag dengan nama "${dto.name.trim()}" sudah ada`,
          ErrorCode.TAG_NAME_CONFLICT,
        );
      }
      throw error;
    }
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateTagDto,
  ): Promise<TagItem> {
    const data: Prisma.TagUpdateManyMutationInput = {};
    if (dto.name !== undefined) {
      data.name = dto.name.trim();
      data.slug = normalizeTagSlug(dto.name);
    }
    if (dto.color !== undefined) data.color = dto.color;
    if (dto.keywords !== undefined) {
      data.keywords = normalizeKeywords(dto.keywords);
    }

    try {
      const result = await this.prisma.tag.updateMany({
        where: { id, userId },
        data,
      });

      if (result.count === 0) {
        throw new DomainException(
          HttpStatus.NOT_FOUND,
          'Tag tidak ditemukan',
          ErrorCode.TAG_NOT_FOUND,
        );
      }

      const updated = await this.prisma.tag.findFirst({
        where: { id, userId },
        include: { _count: { select: { logEntries: true } } },
      });

      if (!updated) {
        throw new DomainException(
          HttpStatus.NOT_FOUND,
          'Tag tidak ditemukan',
          ErrorCode.TAG_NOT_FOUND,
        );
      }

      return toTagItem(updated);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new DomainException(
          HttpStatus.CONFLICT,
          `Tag dengan nama "${dto.name?.trim() ?? ''}" sudah ada`,
          ErrorCode.TAG_NAME_CONFLICT,
        );
      }
      throw error;
    }
  }

  /** Menghapus tag saja; pivot terhapus cascade dan logbook tetap utuh. */
  async remove(userId: string, id: string): Promise<void> {
    const result = await this.prisma.tag.deleteMany({
      where: { id, userId },
    });
    if (result.count === 0) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'Tag tidak ditemukan',
        ErrorCode.TAG_NOT_FOUND,
      );
    }
  }

  /**
   * Memastikan seluruh ID tag benar-benar milik `userId` (anti-IDOR).
   * Bila ada satu pun yang tidak ada atau milik user lain -> 404 TAG_NOT_FOUND.
   */
  async assertOwnedTagIds(
    userId: string,
    tagIds: readonly string[],
  ): Promise<string[]> {
    const unique = [...new Set(tagIds)];
    if (unique.length === 0) return [];

    const owned = await this.prisma.tag.findMany({
      where: { userId, id: { in: unique } },
      select: { id: true },
    });

    if (owned.length !== unique.length) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'Satu atau lebih tag tidak ditemukan',
        ErrorCode.TAG_NOT_FOUND,
      );
    }
    return unique;
  }

  /** Menentukan ID tag otomatis dari deskripsi terhadap tag milik `userId`. */
  async findAutoTagIds(userId: string, description: string): Promise<string[]> {
    const tags = await this.prisma.tag.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, keywords: true },
    });
    return matchAutoTags(description, tags, MAX_TAGS_PER_LOG);
  }
}
