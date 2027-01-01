import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';
import {
  ErrorCode,
  MAX_SCHEDULE_DURATION_DAYS,
  MAX_SCHEDULE_DURATION_MS,
  type CreateScheduleEventDto,
  type ListScheduleEventsQuery,
  type ScheduleEvent,
  type UpdateScheduleEventDto,
  type UpdateScheduleEventStatusDto,
} from '@daydone/shared';
import { DomainException } from '../common/errors/domain.exception.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  SCHEDULE_EVENT_TAGS_INCLUDE,
  toScheduleEventResponse,
} from './schedule.mapper.js';

@Injectable()
export class ScheduleService {
  constructor(private readonly prisma: PrismaService) {}

  private eventNotFound(): DomainException {
    return new DomainException(
      HttpStatus.NOT_FOUND,
      'Jadwal kegiatan tidak ditemukan.',
      ErrorCode.SCHEDULE_EVENT_NOT_FOUND,
    );
  }

  private tagNotFound(): DomainException {
    return new DomainException(
      HttpStatus.NOT_FOUND,
      'Satu atau lebih tag jadwal tidak ditemukan.',
      ErrorCode.SCHEDULE_TAG_NOT_FOUND,
    );
  }

  /**
   * Memastikan seluruh `tagIds` milik `userId` di dalam transaksi aktif.
   * Jika ada tag yang tidak ada atau milik pengguna lain -> 404 SCHEDULE_TAG_NOT_FOUND.
   */
  private async assertOwnedTagIdsTx(
    tx: Prisma.TransactionClient,
    userId: string,
    tagIds: readonly string[],
  ): Promise<void> {
    if (tagIds.length === 0) return;

    const owned = await tx.tag.findMany({
      where: { userId, id: { in: [...tagIds] } },
      select: { id: true },
    });

    if (owned.length !== tagIds.length) {
      throw this.tagNotFound();
    }
  }

  /** Memvalidasi pasangan waktu final (penting terutama untuk PATCH parsial). */
  private assertValidTimeRange(startAt: Date, endAt: Date): void {
    const durationMs = endAt.getTime() - startAt.getTime();
    if (durationMs <= 0) {
      throw new BadRequestException(
        'Waktu selesai (endAt) harus setelah waktu mulai (startAt)',
      );
    }
    if (durationMs > MAX_SCHEDULE_DURATION_MS) {
      throw new BadRequestException(
        `Durasi satu jadwal maksimal ${MAX_SCHEDULE_DURATION_DAYS} hari`,
      );
    }
  }

  /**
   * Mengambil daftar jadwal milik pengguna dengan semantik overlap rentang:
   * `startAt < to` DAN `endAt > from`.
   */
  async findAll(
    userId: string,
    query: ListScheduleEventsQuery,
  ): Promise<ScheduleEvent[]> {
    const fromDate = new Date(query.from);
    const toDate = new Date(query.to);

    const where: Prisma.ScheduleEventWhereInput = {
      userId,
      startAt: { lt: toDate },
      endAt: { gt: fromDate },
    };

    if (query.status !== undefined) {
      where.status = query.status;
    }

    if (query.tagId !== undefined) {
      where.tags = { some: { tagId: query.tagId } };
    }

    const events = await this.prisma.scheduleEvent.findMany({
      where,
      orderBy: [{ startAt: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      include: { tags: SCHEDULE_EVENT_TAGS_INCLUDE },
    });

    return events.map(toScheduleEventResponse);
  }

  async findOne(userId: string, id: string): Promise<ScheduleEvent> {
    const event = await this.prisma.scheduleEvent.findFirst({
      where: { id, userId },
      include: { tags: SCHEDULE_EVENT_TAGS_INCLUDE },
    });

    if (!event) {
      throw this.eventNotFound();
    }

    return toScheduleEventResponse(event);
  }

  async create(
    userId: string,
    dto: CreateScheduleEventDto,
  ): Promise<ScheduleEvent> {
    const startAt = new Date(dto.startAt);
    const endAt = new Date(dto.endAt);
    this.assertValidTimeRange(startAt, endAt);

    const tagIds = dto.tagIds ?? [];

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        await this.assertOwnedTagIdsTx(tx, userId, tagIds);

        return tx.scheduleEvent.create({
          data: {
            userId,
            title: dto.title,
            description: dto.description ?? null,
            location: dto.location ?? null,
            startAt,
            endAt,
            timezone: dto.timezone,
            allDay: dto.allDay,
            reminderMinutes: dto.reminderMinutes ?? null,
            ...(tagIds.length > 0 && {
              tags: {
                create: tagIds.map((tagId) => ({ tagId })),
              },
            }),
          },
          include: { tags: SCHEDULE_EVENT_TAGS_INCLUDE },
        });
      });

      return toScheduleEventResponse(created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw this.tagNotFound();
      }
      throw error;
    }
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateScheduleEventDto,
  ): Promise<ScheduleEvent> {
    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const existing = await tx.scheduleEvent.findFirst({
          where: { id, userId },
          select: { id: true, startAt: true, endAt: true },
        });

        if (!existing) {
          throw this.eventNotFound();
        }

        const nextStartAt =
          dto.startAt !== undefined ? new Date(dto.startAt) : existing.startAt;
        const nextEndAt =
          dto.endAt !== undefined ? new Date(dto.endAt) : existing.endAt;

        if (dto.startAt !== undefined || dto.endAt !== undefined) {
          this.assertValidTimeRange(nextStartAt, nextEndAt);
        }

        if (dto.tagIds !== undefined) {
          await this.assertOwnedTagIdsTx(tx, userId, dto.tagIds);
        }

        const data: Prisma.ScheduleEventUpdateManyMutationInput = {};
        if (dto.title !== undefined) data.title = dto.title;
        if (dto.description !== undefined) data.description = dto.description;
        if (dto.location !== undefined) data.location = dto.location;
        if (dto.startAt !== undefined) data.startAt = nextStartAt;
        if (dto.endAt !== undefined) data.endAt = nextEndAt;
        if (dto.timezone !== undefined) data.timezone = dto.timezone;
        if (dto.allDay !== undefined) data.allDay = dto.allDay;
        if (dto.reminderMinutes !== undefined) {
          data.reminderMinutes = dto.reminderMinutes;
        }

        if (Object.keys(data).length > 0) {
          const result = await tx.scheduleEvent.updateMany({
            where: { id, userId },
            data,
          });
          if (result.count === 0) {
            throw this.eventNotFound();
          }
        }

        if (dto.tagIds !== undefined) {
          await tx.scheduleEventTag.deleteMany({
            where: { scheduleEventId: id },
          });
          if (dto.tagIds.length > 0) {
            await tx.scheduleEventTag.createMany({
              data: dto.tagIds.map((tagId) => ({
                scheduleEventId: id,
                tagId,
              })),
            });
          }
        }

        const refreshed = await tx.scheduleEvent.findFirst({
          where: { id, userId },
          include: { tags: SCHEDULE_EVENT_TAGS_INCLUDE },
        });

        if (!refreshed) {
          throw this.eventNotFound();
        }

        return refreshed;
      });

      return toScheduleEventResponse(updated);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw this.tagNotFound();
      }
      throw error;
    }
  }

  async updateStatus(
    userId: string,
    id: string,
    dto: UpdateScheduleEventStatusDto,
  ): Promise<ScheduleEvent> {
    const result = await this.prisma.scheduleEvent.updateMany({
      where: { id, userId },
      data: { status: dto.status },
    });

    if (result.count === 0) {
      throw this.eventNotFound();
    }

    return this.findOne(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.prisma.scheduleEvent.deleteMany({
      where: { id, userId },
    });

    if (result.count === 0) {
      throw this.eventNotFound();
    }
  }
}