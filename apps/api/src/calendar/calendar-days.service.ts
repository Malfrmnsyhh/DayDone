import { HttpStatus, Injectable } from '@nestjs/common';
import {
  calculateCalendarStreak,
  computeCalendarMonthSummary,
  computeCalendarPeriodProgress,
  ErrorCode,
  evaluateCalendarDay,
  getIsoMonthBounds,
  type CalendarDayStatus,
  type CalendarOverview,
  type CalendarOverviewQuery,
  type ListCalendarDayStatusesQuery,
  type UpsertCalendarDayStatusDto,
} from '@daydone/shared';
import { fromDbDate, toDbDate } from '../common/date.js';
import { DomainException } from '../common/errors/domain.exception.js';
import type { CalendarDayStatusType as PrismaCalendarDayStatusType } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  toCalendarDayStatusDto,
  toInternshipPeriodDto,
} from './calendar.mapper.js';

@Injectable()
export class CalendarDaysService {
  constructor(private readonly prisma: PrismaService) {}

  async listDayStatuses(
    userId: string,
    query: ListCalendarDayStatusesQuery,
  ): Promise<CalendarDayStatus[]> {
    const statuses = await this.prisma.calendarDayStatus.findMany({
      where: {
        userId,
        date: {
          gte: toDbDate(query.from),
          lte: toDbDate(query.to),
        },
      },
      orderBy: { date: 'asc' },
    });

    return statuses.map(toCalendarDayStatusDto);
  }

  async upsertDayStatus(
    userId: string,
    date: string,
    dto: UpsertCalendarDayStatusDto,
  ): Promise<CalendarDayStatus> {
    const dateDb = toDbDate(date);

    const saved = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "users" WHERE id = ${userId}::uuid FOR UPDATE`;

      const targetPeriod = dto.periodId
        ? await tx.internshipPeriod.findFirst({
            where: { id: dto.periodId, userId },
          })
        : await tx.internshipPeriod.findFirst({
            where: { userId, isActive: true },
          });

      if (!targetPeriod) {
        if (dto.periodId) {
          throw new DomainException(
            HttpStatus.NOT_FOUND,
            'Periode magang tidak ditemukan',
            ErrorCode.CALENDAR_PERIOD_NOT_FOUND,
          );
        }
        throw new DomainException(
          HttpStatus.BAD_REQUEST,
          'Belum ada periode magang aktif. Buat atau aktifkan periode terlebih dahulu.',
          ErrorCode.CALENDAR_NO_ACTIVE_PERIOD,
        );
      }

      const periodStart = fromDbDate(targetPeriod.startDate);
      const periodEnd = fromDbDate(targetPeriod.endDate);

      if (date < periodStart || date > periodEnd) {
        throw new DomainException(
          HttpStatus.BAD_REQUEST,
          `Tanggal ${date} berada di luar rentang periode "${targetPeriod.name}" (${periodStart} s.d. ${periodEnd})`,
          ErrorCode.CALENDAR_DATE_OUT_OF_PERIOD,
        );
      }

      return tx.calendarDayStatus.upsert({
        where: {
          userId_date: {
            userId,
            date: dateDb,
          },
        },
        create: {
          userId,
          periodId: targetPeriod.id,
          date: dateDb,
          status: dto.status as PrismaCalendarDayStatusType,
          note: dto.note ?? null,
        },
        update: {
          periodId: targetPeriod.id,
          status: dto.status as PrismaCalendarDayStatusType,
          note: dto.note ?? null,
        },
      });
    });

    return toCalendarDayStatusDto(saved);
  }

  async deleteDayStatus(userId: string, date: string): Promise<void> {
    const result = await this.prisma.calendarDayStatus.deleteMany({
      where: {
        userId,
        date: toDbDate(date),
      },
    });

    if (result.count === 0) {
      throw new DomainException(
        HttpStatus.NOT_FOUND,
        `Status khusus untuk tanggal ${date} tidak ditemukan`,
        ErrorCode.CALENDAR_DAY_STATUS_NOT_FOUND,
      );
    }
  }

  async getOverview(
    userId: string,
    query: CalendarOverviewQuery,
  ): Promise<CalendarOverview> {
    const today = query.today ?? fromDbDate(new Date());
    const activePeriodEntity = await this.prisma.internshipPeriod.findFirst({
      where: { userId, isActive: true },
    });

    if (!activePeriodEntity) {
      return {
        hasActivePeriod: false,
        fallbackMode: 'WEEKDAYS_MON_FRI',
        month: query.month,
        today,
        activePeriod: null,
        todayStatus: null,
        dayStatuses: [],
        monthSummary: null,
        streakDays: null,
        periodProgress: null,
      };
    }

    const activePeriod = toInternshipPeriodDto(activePeriodEntity);
    const { startDate: monthStart, endDate: monthEnd } = getIsoMonthBounds(
      query.month,
    );

    const logQueryStart =
      activePeriod.startDate < monthStart ? activePeriod.startDate : monthStart;
    const logQueryEnd =
      activePeriod.endDate > monthEnd ? activePeriod.endDate : monthEnd;

    const [periodStatusEntities, logEntities] = await this.prisma.$transaction([
      this.prisma.calendarDayStatus.findMany({
        where: {
          userId,
          periodId: activePeriod.id,
        },
        orderBy: { date: 'asc' },
      }),
      this.prisma.logEntry.findMany({
        where: {
          userId,
          date: {
            gte: toDbDate(logQueryStart),
            lte: toDbDate(logQueryEnd),
          },
        },
        select: { date: true },
        orderBy: { date: 'asc' },
      }),
    ]);

    const allPeriodStatuses = periodStatusEntities.map(toCalendarDayStatusDto);
    const monthDayStatuses = allPeriodStatuses.filter(
      (item) => item.date >= monthStart && item.date <= monthEnd,
    );
    const loggedDates = logEntities.map((entry) => fromDbDate(entry.date));

    const todayStatus = evaluateCalendarDay(today, activePeriod, allPeriodStatuses);
    const monthSummary = computeCalendarMonthSummary(
      query.month,
      today,
      activePeriod,
      allPeriodStatuses,
      loggedDates,
    );
    const streakDays = calculateCalendarStreak(
      activePeriod,
      allPeriodStatuses,
      loggedDates,
      today,
    );
    const periodProgress = computeCalendarPeriodProgress(
      activePeriod,
      allPeriodStatuses,
      loggedDates,
      today,
    );

    return {
      hasActivePeriod: true,
      fallbackMode: null,
      month: query.month,
      today,
      activePeriod,
      todayStatus,
      dayStatuses: monthDayStatuses,
      monthSummary,
      streakDays,
      periodProgress,
    };
  }
}
