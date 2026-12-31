import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import type { LogTagDistributionItem, TagColor } from '@daydone/shared';
import { AttachmentsService } from '../attachments/attachments.service.js';
import { fromDbDate, toDbDate } from '../common/date.js';
import { DomainException } from '../common/errors/domain.exception.js';
import { ErrorCode } from '../common/errors/error-codes.js';
import { DriveStatus, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TagsService } from '../tags/tags.service.js';
import type {
  CreateLogDto,
  ListLogsQuery,
  LogStats,
  UpdateLogDto,
} from './dto/log.schema.js';
import {
  LOG_TAGS_INCLUDE,
  toLogListItemResponse,
  toLogResponse,
  type LogResponse,
  type PaginatedLogsResponse,
  type UrlBuilder,
} from './logs.mapper.js';

@Injectable()
export class LogsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachmentsService: AttachmentsService,
    private readonly tagsService: TagsService,
  ) {}

  /** P2003 (FK) pada relasi tag = tag terhapus di sela validasi dan simpan. */
  private tagNotFound(): DomainException {
    return new DomainException(
      HttpStatus.NOT_FOUND,
      'Satu atau lebih tag tidak ditemukan',
      ErrorCode.TAG_NOT_FOUND,
    );
  }

  private async getUrlBuilder(userId: string): Promise<UrlBuilder | undefined> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { driveStatus: true },
    });

    if (user?.driveStatus === DriveStatus.NEEDS_RECONNECT) {
      return undefined;
    }

    return (attachmentId: string) =>
      this.attachmentsService.buildAttachmentUrl(attachmentId, userId);
  }

  async findAll(
    userId: string,
    query: ListLogsQuery,
  ): Promise<PaginatedLogsResponse> {
    const where: Prisma.LogEntryWhereInput = {
      userId,
    };

    if (query.from || query.to) {
      where.date = {};
      if (query.from) {
        where.date.gte = toDbDate(query.from);
      }
      if (query.to) {
        where.date.lte = toDbDate(query.to);
      }
    }

    if (query.search) {
      where.description = {
        contains: query.search,
        mode: 'insensitive',
      };
    }

    // where sudah ter-scope userId: tagId milik user lain hanya menghasilkan daftar kosong.
    if (query.tagId) {
      where.tags = { some: { tagId: query.tagId } };
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, logs] = await this.prisma.$transaction([
      this.prisma.logEntry.count({ where }),
      this.prisma.logEntry.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'desc' },
        include: {
          attachments: {
            orderBy: { position: 'asc' },
            take: 1,
          },
          tags: LOG_TAGS_INCLUDE,
          _count: {
            select: { attachments: true },
          },
        },
      }),
    ]);

    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const urlBuilder = await this.getUrlBuilder(userId);

    return {
      data: logs.map((log) => toLogListItemResponse(log, urlBuilder)),
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async findOne(userId: string, id: string): Promise<LogResponse> {
    const log = await this.prisma.logEntry.findFirst({
      where: { id, userId },
      include: {
        attachments: {
          orderBy: { position: 'asc' },
        },
        tags: LOG_TAGS_INCLUDE,
      },
    });

    if (!log) {
      throw new NotFoundException(`Logbook dengan id ${id} tidak ditemukan`);
    }

    const urlBuilder = await this.getUrlBuilder(userId);
    return toLogResponse(log, urlBuilder);
  }

  async findByDate(userId: string, date: string): Promise<LogResponse> {
    const dbDate = toDbDate(date);
    const log = await this.prisma.logEntry.findUnique({
      where: {
        userId_date: {
          userId,
          date: dbDate,
        },
      },
      include: {
        attachments: {
          orderBy: { position: 'asc' },
        },
        tags: LOG_TAGS_INCLUDE,
      },
    });

    if (!log) {
      throw new NotFoundException(
        `Logbook untuk tanggal ${date} tidak ditemukan`,
      );
    }

    const urlBuilder = await this.getUrlBuilder(userId);
    return toLogResponse(log, urlBuilder);
  }

  async stats(userId: string, month: string): Promise<LogStats> {
    const startDate = toDbDate(`${month}-01`);
    const nextMonthStr = this.getNextMonthString(month);
    const nextMonthDate = toDbDate(nextMonthStr);

    const [totalAllTime, monthLogs] = await this.prisma.$transaction([
      this.prisma.logEntry.count({
        where: { userId },
      }),
      this.prisma.logEntry.findMany({
        where: {
          userId,
          date: {
            gte: startDate,
            lt: nextMonthDate,
          },
        },
        select: {
          date: true,
          tags: {
            select: {
              tag: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  color: true,
                },
              },
            },
          },
        },
        orderBy: {
          date: 'asc',
        },
      }),
    ]);

    const tagCounts = new Map<string, LogTagDistributionItem>();
    let taggedLogCount = 0;

    for (const log of monthLogs) {
      const logTags = log.tags ?? [];
      const seenInLog = new Set<string>();

      for (const pivot of logTags) {
        const tag = pivot.tag;
        if (!tag || seenInLog.has(tag.id)) continue;
        seenInLog.add(tag.id);

        const existing = tagCounts.get(tag.id);
        if (existing) {
          existing.logCount += 1;
        } else {
          tagCounts.set(tag.id, {
            tagId: tag.id,
            name: tag.name,
            slug: tag.slug,
            color: tag.color as TagColor,
            logCount: 1,
          });
        }
      }

      if (seenInLog.size > 0) {
        taggedLogCount += 1;
      }
    }

    const tagDistribution = Array.from(tagCounts.values()).sort((a, b) => {
      if (b.logCount !== a.logCount) return b.logCount - a.logCount;
      const cmp = a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
      return cmp !== 0 ? cmp : a.name.localeCompare(b.name);
    });

    return {
      month,
      totalThisMonth: monthLogs.length,
      totalAllTime,
      loggedDates: monthLogs.map((log) => fromDbDate(log.date)),
      tagDistribution,
      taggedLogCount,
      untaggedLogCount: monthLogs.length - taggedLogCount,
    };
  }

  private getNextMonthString(yearMonth: string): string {
    const [yearStr, monthStr] = yearMonth.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);

    if (month === 12) {
      return `${year + 1}-01-01`;
    }

    const nextMonth = String(month + 1).padStart(2, '0');
    return `${year}-${nextMonth}-01`;
  }

  async create(userId: string, dto: CreateLogDto): Promise<LogResponse> {
    const dbDate = toDbDate(dto.date);

    // tagIds tidak dikirim -> auto-tag dari deskripsi; dikirim (termasuk []) -> ikuti persis.
    const tagIds =
      dto.tagIds === undefined
        ? await this.tagsService.findAutoTagIds(userId, dto.description)
        : await this.tagsService.assertOwnedTagIds(userId, dto.tagIds);

    try {
      const log = await this.prisma.logEntry.create({
        data: {
          userId,
          date: dbDate,
          description: dto.description,
          ...(tagIds.length > 0 && {
            tags: { create: tagIds.map((tagId) => ({ tagId })) },
          }),
        },
        include: {
          attachments: {
            orderBy: { position: 'asc' },
          },
          tags: LOG_TAGS_INCLUDE,
        },
      });

      const urlBuilder = await this.getUrlBuilder(userId);
      return toLogResponse(log, urlBuilder);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw this.tagNotFound();
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.logEntry.findFirst({
          where: { userId, date: dbDate },
          select: { id: true },
        });

        throw new DomainException(
          HttpStatus.CONFLICT,
          `Logbook untuk tanggal ${dto.date} sudah ada`,
          ErrorCode.LOG_DATE_CONFLICT,
          { existingLogId: existing?.id },
        );
      }
      throw error;
    }
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateLogDto,
  ): Promise<LogResponse> {
    const dbDate = dto.date ? toDbDate(dto.date) : undefined;
    const hasExplicitTags = dto.tagIds !== undefined && dto.tagIds.length > 0;
    const wantsAutoTag = dto.autoTag === true && !hasExplicitTags;
    const clearsTags = dto.tagIds !== undefined && dto.tagIds.length === 0 && !wantsAutoTag;

    // Validasi kepemilikan SEBELUM transaksi (anti-IDOR); 404 untuk tag asing.
    let nextTagIds: string[] | undefined;
    if (hasExplicitTags) {
      nextTagIds = await this.tagsService.assertOwnedTagIds(userId, dto.tagIds!);
    } else if (clearsTags) {
      nextTagIds = [];
    } else if (wantsAutoTag) {
      const description =
        dto.description ??
        (
          await this.prisma.logEntry.findFirst({
            where: { id, userId },
            select: { description: true },
          })
        )?.description;
      if (description === undefined) {
        throw new NotFoundException(`Logbook dengan id ${id} tidak ditemukan`);
      }
      nextTagIds = await this.tagsService.findAutoTagIds(userId, description);
    }

    try {
      const hasLogChanges = dbDate !== undefined || dto.description !== undefined;

      await this.prisma.$transaction(async (tx) => {
        const result = hasLogChanges
          ? await tx.logEntry.updateMany({
              where: { id, userId },
              data: {
                ...(dbDate !== undefined && { date: dbDate }),
                ...(dto.description !== undefined && {
                  description: dto.description,
                }),
              },
            })
          : {
              count: await tx.logEntry.count({ where: { id, userId } }),
            };

        if (result.count === 0) {
          throw new NotFoundException(
            `Logbook dengan id ${id} tidak ditemukan`,
          );
        }

        if (nextTagIds !== undefined) {
          await tx.logEntryTag.deleteMany({ where: { logEntryId: id } });
          if (nextTagIds.length > 0) {
            await tx.logEntryTag.createMany({
              data: nextTagIds.map((tagId) => ({ logEntryId: id, tagId })),
            });
          }
        }
      });

      return await this.findOne(userId, id);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw this.tagNotFound();
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.logEntry.findFirst({
          where: { userId, date: dbDate },
          select: { id: true },
        });

        throw new DomainException(
          HttpStatus.CONFLICT,
          `Logbook untuk tanggal ${dto.date} sudah ada`,
          ErrorCode.LOG_DATE_CONFLICT,
          { existingLogId: existing?.id },
        );
      }
      throw error;
    }
  }

  async remove(userId: string, id: string): Promise<void> {
    const log = await this.prisma.logEntry.findFirst({
      where: { id, userId },
      select: {
        attachments: {
          select: { driveFileId: true },
        },
      },
    });

    if (!log) {
      throw new NotFoundException(`Logbook dengan id ${id} tidak ditemukan`);
    }

    const result = await this.prisma.logEntry.deleteMany({
      where: { id, userId },
    });

    if (result.count === 0) {
      throw new NotFoundException(`Logbook dengan id ${id} tidak ditemukan`);
    }

    // Pindahkan seluruh file lampiran di Drive ke Trash (best-effort)
    if (log.attachments.length > 0) {
      await this.attachmentsService.trashAttachmentsForLog(
        userId,
        log.attachments,
      );
    }
  }
}
