import { ErrorCode } from '@daydone/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { CalendarDaysService } from './calendar-days.service.js';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const PERIOD_ID = '22222222-2222-4222-8222-222222222222';
const STATUS_ID = '33333333-3333-4333-8333-333333333333';

function makePeriodRow() {
  return {
    id: PERIOD_ID,
    userId: USER_ID,
    name: 'Magang Nov',
    institution: null,
    startDate: new Date('2026-11-02T00:00:00.000Z'),
    endDate: new Date('2026-11-20T00:00:00.000Z'),
    workdays: [1, 2, 3, 4, 5],
    targetLogCount: null,
    isActive: true,
    createdAt: new Date('2026-11-01T00:00:00.000Z'),
    updatedAt: new Date('2026-11-01T00:00:00.000Z'),
  };
}

function makeStatusRow(
  date = '2026-11-03',
  status = 'HOLIDAY',
  note: string | null = 'Libur nasional',
) {
  return {
    id: STATUS_ID,
    userId: USER_ID,
    periodId: PERIOD_ID,
    date: new Date(`${date}T00:00:00.000Z`),
    status,
    note,
    createdAt: new Date('2026-11-01T00:00:00.000Z'),
    updatedAt: new Date('2026-11-01T00:00:00.000Z'),
  };
}

describe('CalendarDaysService', () => {
  let tx: {
    $queryRaw: ReturnType<typeof vi.fn>;
    internshipPeriod: { findFirst: ReturnType<typeof vi.fn> };
    calendarDayStatus: { upsert: ReturnType<typeof vi.fn> };
  };
  let prisma: {
    internshipPeriod: { findFirst: ReturnType<typeof vi.fn> };
    calendarDayStatus: {
      findMany: ReturnType<typeof vi.fn>;
      deleteMany: ReturnType<typeof vi.fn>;
    };
    logEntry: { findMany: ReturnType<typeof vi.fn> };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let service: CalendarDaysService;

  beforeEach(() => {
    tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      internshipPeriod: { findFirst: vi.fn().mockResolvedValue(makePeriodRow()) },
      calendarDayStatus: { upsert: vi.fn().mockResolvedValue(makeStatusRow()) },
    };
    prisma = {
      internshipPeriod: { findFirst: vi.fn().mockResolvedValue(makePeriodRow()) },
      calendarDayStatus: {
        findMany: vi.fn().mockResolvedValue([makeStatusRow()]),
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      logEntry: {
        findMany: vi.fn().mockResolvedValue([
          { date: new Date('2026-11-02T00:00:00.000Z') },
          { date: new Date('2026-11-04T00:00:00.000Z') },
        ]),
      },
      $transaction: vi.fn(async (arg: unknown) => {
        if (typeof arg === 'function') {
          return arg(tx);
        }
        return Promise.all(arg as Promise<unknown>[]);
      }),
    };
    service = new CalendarDaysService(prisma as unknown as PrismaService);
  });

  it('upsertDayStatus menolak tanggal di luar rentang periode dengan CALENDAR_DATE_OUT_OF_PERIOD', async () => {
    await expect(
      service.upsertDayStatus(USER_ID, '2026-11-25', { status: 'HOLIDAY' }),
    ).rejects.toMatchObject({
      code: ErrorCode.CALENDAR_DATE_OUT_OF_PERIOD,
    });
    expect(tx.calendarDayStatus.upsert).not.toHaveBeenCalled();
  });

  it('upsertDayStatus menolak bila belum ada periode aktif dengan CALENDAR_NO_ACTIVE_PERIOD', async () => {
    tx.internshipPeriod.findFirst.mockResolvedValueOnce(null);

    await expect(
      service.upsertDayStatus(USER_ID, '2026-11-05', { status: 'WFH' }),
    ).rejects.toMatchObject({
      code: ErrorCode.CALENDAR_NO_ACTIVE_PERIOD,
    });
  });

  it('upsertDayStatus menolak periodId milik pengguna lain dengan CALENDAR_PERIOD_NOT_FOUND', async () => {
    tx.internshipPeriod.findFirst.mockResolvedValueOnce(null);

    await expect(
      service.upsertDayStatus(USER_ID, '2026-11-05', {
        status: 'WFH',
        periodId: '99999999-9999-4999-8999-999999999999',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.CALENDAR_PERIOD_NOT_FOUND,
    });
  });

  it('deleteDayStatus menolak 404 bila status tanggal tidak ditemukan', async () => {
    prisma.calendarDayStatus.deleteMany.mockResolvedValueOnce({ count: 0 });

    await expect(
      service.deleteDayStatus(USER_ID, '2026-11-03'),
    ).rejects.toMatchObject({
      code: ErrorCode.CALENDAR_DAY_STATUS_NOT_FOUND,
    });
  });

  it('getOverview mengembalikan fallback aman (bukan error) bila belum ada periode aktif', async () => {
    prisma.internshipPeriod.findFirst.mockResolvedValueOnce(null);

    const overview = await service.getOverview(USER_ID, {
      month: '2026-11',
      today: '2026-11-05',
    });

    expect(overview).toEqual({
      hasActivePeriod: false,
      fallbackMode: 'WEEKDAYS_MON_FRI',
      month: '2026-11',
      today: '2026-11-05',
      activePeriod: null,
      todayStatus: null,
      dayStatuses: [],
      monthSummary: null,
      streakDays: null,
      periodProgress: null,
    });
  });

  it('getOverview menghitung status hari ini, ringkasan bulan, streak, dan progress periode secara akurat', async () => {
    const overview = await service.getOverview(USER_ID, {
      month: '2026-11',
      today: '2026-11-04',
    });

    expect(overview.hasActivePeriod).toBe(true);
    expect(overview.fallbackMode).toBeNull();
    expect(overview.activePeriod?.id).toBe(PERIOD_ID);
    expect(overview.monthSummary).toMatchObject({
      requiredDaysElapsed: 2, // 2 Nov & 4 Nov (3 Nov HOLIDAY)
      requiredDaysFilled: 2,
      missingDates: [],
      exemptDaysCount: 1,
      completionRate: 100,
    });
    expect(overview.streakDays).toBe(2); // 4 Nov & 2 Nov, melewati 3 Nov HOLIDAY
    expect(overview.periodProgress?.totalRequiredDays).toBe(14); // 15 hari kerja - 1 HOLIDAY
  });
});
