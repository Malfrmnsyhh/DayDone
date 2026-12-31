import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';
import {
  ErrorCode,
  type CreateInternshipPeriodDto,
  type InternshipPeriod,
  type UpdateInternshipPeriodDto,
} from '@daydone/shared';
import { fromDbDate, toDbDate } from '../common/date.js';
import { DomainException } from '../common/errors/domain.exception.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { toInternshipPeriodDto } from './calendar.mapper.js';

@Injectable()
export class CalendarPeriodsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPeriods(userId: string): Promise<InternshipPeriod[]> {
    const periods = await this.prisma.internshipPeriod.findMany({
      where: { userId },
      orderBy: [{ isActive: 'desc' }, { startDate: 'desc' }],
    });
    return periods.map(toInternshipPeriodDto);
  }

  async createPeriod(
    userId: string,
    dto: CreateInternshipPeriodDto,
  ): Promise<InternshipPeriod> {
    const startDb = toDbDate(dto.startDate);
    const endDb = toDbDate(dto.endDate);
    const shouldActivate = dto.isActive ?? true;

    const created = await this.prisma.$transaction(async (tx) => {
      // Kunci baris user agar validasi tumpang tindih & satu periode aktif aman terhadap concurrency.
      await tx.$queryRaw`SELECT id FROM "users" WHERE id = ${userId}::uuid FOR UPDATE`;

      const overlapping = await tx.internshipPeriod.findFirst({
        where: {
          userId,
          startDate: { lte: endDb },
          endDate: { gte: startDb },
        },
        select: { id: true, name: true, startDate: true, endDate: true },
      });

      if (overlapping) {
        throw new DomainException(
          HttpStatus.CONFLICT,
          `Rentang tanggal bertumpukan dengan periode "${overlapping.name}" (${fromDbDate(overlapping.startDate)} s.d. ${fromDbDate(overlapping.endDate)})`,
          ErrorCode.CALENDAR_PERIOD_OVERLAP,
          { conflictingPeriodId: overlapping.id },
        );
      }

      if (shouldActivate) {
        await tx.internshipPeriod.updateMany({
          where: { userId, isActive: true },
          data: { isActive: false },
        });
      }

      return tx.internshipPeriod.create({
        data: {
          userId,
          name: dto.name.trim(),
          institution: dto.institution ?? null,
          startDate: startDb,
          endDate: endDb,
          workdays: dto.workdays,
          targetLogCount: dto.targetLogCount ?? null,
          isActive: shouldActivate,
        },
      });
    });

    return toInternshipPeriodDto(created);
  }

  async updatePeriod(
    userId: string,
    id: string,
    dto: UpdateInternshipPeriodDto,
  ): Promise<InternshipPeriod> {
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "users" WHERE id = ${userId}::uuid FOR UPDATE`;

      const existing = await tx.internshipPeriod.findFirst({
        where: { id, userId },
      });

      if (!existing) {
        throw new DomainException(
          HttpStatus.NOT_FOUND,
          'Periode magang tidak ditemukan',
          ErrorCode.CALENDAR_PERIOD_NOT_FOUND,
        );
      }

      const nextStartStr = dto.startDate ?? fromDbDate(existing.startDate);
      const nextEndStr = dto.endDate ?? fromDbDate(existing.endDate);

      if (nextEndStr < nextStartStr) {
        throw new BadRequestException(
          'Tanggal selesai tidak boleh sebelum tanggal mulai',
        );
      }

      const nextStartDb = toDbDate(nextStartStr);
      const nextEndDb = toDbDate(nextEndStr);

      if (dto.startDate !== undefined || dto.endDate !== undefined) {
        const overlapping = await tx.internshipPeriod.findFirst({
          where: {
            userId,
            id: { not: id },
            startDate: { lte: nextEndDb },
            endDate: { gte: nextStartDb },
          },
          select: { id: true, name: true, startDate: true, endDate: true },
        });

        if (overlapping) {
          throw new DomainException(
            HttpStatus.CONFLICT,
            `Rentang tanggal bertumpukan dengan periode "${overlapping.name}" (${fromDbDate(overlapping.startDate)} s.d. ${fromDbDate(overlapping.endDate)})`,
            ErrorCode.CALENDAR_PERIOD_OVERLAP,
            { conflictingPeriodId: overlapping.id },
          );
        }

        // Bersihkan status tanggal yang berada di luar rentang baru agar invarian periode terjaga.
        await tx.calendarDayStatus.deleteMany({
          where: {
            userId,
            periodId: id,
            OR: [{ date: { lt: nextStartDb } }, { date: { gt: nextEndDb } }],
          },
        });
      }

      if (dto.isActive === true && !existing.isActive) {
        await tx.internshipPeriod.updateMany({
          where: { userId, isActive: true, id: { not: id } },
          data: { isActive: false },
        });
      }

      return tx.internshipPeriod.update({
        where: { id },
        data: {
          ...(dto.name !== undefined && { name: dto.name.trim() }),
          ...(dto.institution !== undefined && {
            institution: dto.institution,
          }),
          ...(dto.startDate !== undefined && { startDate: nextStartDb }),
          ...(dto.endDate !== undefined && { endDate: nextEndDb }),
          ...(dto.workdays !== undefined && { workdays: dto.workdays }),
          ...(dto.targetLogCount !== undefined && {
            targetLogCount: dto.targetLogCount,
          }),
          ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        },
      });
    });

    return toInternshipPeriodDto(updated);
  }

  async deletePeriod(userId: string, id: string): Promise<void> {
    const result = await this.prisma.internshipPeriod.deleteMany({
      where: { id, userId },
    });

    if (result.count === 0) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        'Periode magang tidak ditemukan',
        ErrorCode.CALENDAR_PERIOD_NOT_FOUND,
      );
    }
  }
}
