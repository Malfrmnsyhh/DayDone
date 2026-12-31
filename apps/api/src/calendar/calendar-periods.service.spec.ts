import { BadRequestException } from '@nestjs/common';
import { ErrorCode } from '@daydone/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DomainException } from '../common/errors/domain.exception.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { CalendarPeriodsService } from './calendar-periods.service.js';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const PERIOD_ID = '22222222-2222-4222-8222-222222222222';

function makePeriodRow(overrides: Record<string, unknown> = {}) {
  return {
    id: PERIOD_ID,
    userId: USER_ID,
    name: 'Magang Semester 7',
    institution: 'PT Teknologi Nusantara',
    startDate: new Date('2026-09-01T00:00:00.000Z'),
    endDate: new Date('2026-12-31T00:00:00.000Z'),
    workdays: [1, 2, 3, 4, 5],
    targetLogCount: 80,
    isActive: true,
    createdAt: new Date('2026-09-01T00:00:00.000Z'),
    updatedAt: new Date('2026-09-01T00:00:00.000Z'),
    ...overrides,
  };
}

describe('CalendarPeriodsService', () => {
  let tx: {
    $queryRaw: ReturnType<typeof vi.fn>;
    internshipPeriod: {
      findFirst: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    calendarDayStatus: {
      deleteMany: ReturnType<typeof vi.fn>;
    };
  };
  let prisma: {
    internshipPeriod: {
      findMany: ReturnType<typeof vi.fn>;
      deleteMany: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let service: CalendarPeriodsService;

  beforeEach(() => {
    tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      internshipPeriod: {
        findFirst: vi.fn().mockResolvedValue(null),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        create: vi.fn().mockResolvedValue(makePeriodRow()),
        update: vi.fn().mockResolvedValue(makePeriodRow()),
      },
      calendarDayStatus: {
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
    };
    prisma = {
      internshipPeriod: {
        findMany: vi.fn().mockResolvedValue([makePeriodRow()]),
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: vi.fn(async (cb: (client: typeof tx) => unknown) => cb(tx)),
    };
    service = new CalendarPeriodsService(prisma as unknown as PrismaService);
  });

  it('listPeriods memetakan tanggal ISO dan mengurutkan periode milik pengguna', async () => {
    const result = await service.listPeriods(USER_ID);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: PERIOD_ID,
      name: 'Magang Semester 7',
      startDate: '2026-09-01',
      endDate: '2026-12-31',
      workdays: [1, 2, 3, 4, 5],
      isActive: true,
    });
  });

  it('createPeriod menonaktifkan periode aktif lain secara transaksional saat isActive=true', async () => {
    const created = await service.createPeriod(USER_ID, {
      name: 'Magang Semester 7',
      institution: 'PT Teknologi Nusantara',
      startDate: '2026-09-01',
      endDate: '2026-12-31',
      workdays: [1, 2, 3, 4, 5],
      targetLogCount: 80,
      isActive: true,
    });

    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(tx.internshipPeriod.updateMany).toHaveBeenCalledWith({
      where: { userId: USER_ID, isActive: true },
      data: { isActive: false },
    });
    expect(created.isActive).toBe(true);
  });

  it('createPeriod menolak rentang tumpang tindih dengan 409 CALENDAR_PERIOD_OVERLAP', async () => {
    tx.internshipPeriod.findFirst.mockResolvedValueOnce(
      makePeriodRow({ name: 'Magang Lama' }),
    );

    await expect(
      service.createPeriod(USER_ID, {
        name: 'Magang Baru',
        startDate: '2026-11-01',
        endDate: '2027-01-31',
        workdays: [1, 2, 3, 4, 5],
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.CALENDAR_PERIOD_OVERLAP,
    });
    expect(tx.internshipPeriod.create).not.toHaveBeenCalled();
  });

  it('updatePeriod menolak periode bukan milik pengguna dengan 404 CALENDAR_PERIOD_NOT_FOUND', async () => {
    tx.internshipPeriod.findFirst.mockResolvedValueOnce(null);

    await expect(
      service.updatePeriod(USER_ID, PERIOD_ID, { name: 'Ubah' }),
    ).rejects.toThrow(DomainException);
  });

  it('updatePeriod menolak bila hasil penggabungan endDate < startDate', async () => {
    tx.internshipPeriod.findFirst.mockResolvedValueOnce(
      makePeriodRow({
        startDate: new Date('2026-10-01T00:00:00.000Z'),
        endDate: new Date('2026-12-31T00:00:00.000Z'),
      }),
    );

    await expect(
      service.updatePeriod(USER_ID, PERIOD_ID, { endDate: '2026-09-15' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('deletePeriod menolak bila periode tidak ditemukan atau milik pengguna lain', async () => {
    prisma.internshipPeriod.deleteMany.mockResolvedValueOnce({ count: 0 });
    await expect(service.deletePeriod(USER_ID, PERIOD_ID)).rejects.toMatchObject({
      code: ErrorCode.CALENDAR_PERIOD_NOT_FOUND,
    });
  });
});
