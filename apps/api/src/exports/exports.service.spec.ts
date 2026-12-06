import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { DocxExportService } from './docx-export.service.js';
import { ExportsService } from './exports.service.js';
import type { PdfExportService } from './pdf-export.service.js';

describe('ExportsService', () => {
  const userId = '11111111-1111-4111-8111-111111111111';
  let prisma: any;
  let pdf: { generate: ReturnType<typeof vi.fn> };
  let docx: { generate: ReturnType<typeof vi.fn> };
  let service: ExportsService;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: vi.fn().mockReturnValue('user-query'),
      },
      logEntry: {
        findMany: vi.fn().mockReturnValue('logs-query'),
      },
      $transaction: vi.fn().mockResolvedValue([
        { name: 'Budi', email: 'budi@example.com' },
        [
          {
            date: new Date('2026-11-02T00:00:00.000Z'),
            description: 'Rapat',
            createdAt: new Date('2026-11-02T08:15:00.000Z'),
            _count: { attachments: 1 },
          },
        ],
      ]),
    };
    pdf = { generate: vi.fn().mockResolvedValue(Buffer.from('%PDF-x')) };
    docx = { generate: vi.fn().mockResolvedValue(Buffer.from('PKx')) };
    service = new ExportsService(
      prisma as PrismaService,
      pdf as unknown as PdfExportService,
      docx as unknown as DocxExportService,
    );
  });

  it('query di-scope ke userId, rentang bulan, dan urut tanggal naik', async () => {
    await service.exportMonth(userId, {
      month: '2026-11',
      format: 'pdf',
      tz: 'Asia/Jakarta',
    });
    expect(prisma.logEntry.findMany).toHaveBeenCalledWith({
      where: {
        userId,
        date: {
          gte: new Date('2026-11-01T00:00:00.000Z'),
          lt: new Date('2026-12-01T00:00:00.000Z'),
        },
      },
      orderBy: { date: 'asc' },
      select: {
        date: true,
        description: true,
        createdAt: true,
        _count: { select: { attachments: true } },
      },
    });
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: userId },
      select: { name: true, email: true },
    });
  });

  it('Desember memakai batas atas Januari tahun berikutnya', async () => {
    await service.exportMonth(userId, {
      month: '2026-12',
      format: 'pdf',
      tz: 'UTC',
    });
    const where = prisma.logEntry.findMany.mock.calls[0][0].where;
    expect(where.date.lt).toEqual(new Date('2027-01-01T00:00:00.000Z'));
  });

  it('format pdf memakai PdfExportService dan header yang benar', async () => {
    const file = await service.exportMonth(userId, {
      month: '2026-11',
      format: 'pdf',
      tz: 'Asia/Jakarta',
    });
    expect(pdf.generate).toHaveBeenCalledTimes(1);
    expect(docx.generate).not.toHaveBeenCalled();
    expect(file.contentType).toBe('application/pdf');
    expect(file.fileName).toBe('daydone-logbook-2026-11.pdf');
    const model = pdf.generate.mock.calls[0][0];
    expect(model.title).toBe('Log Kegiatan — November 2026');
    expect(model.subtitle).toBe('Budi · 1 entri logbook');
    expect(model.rows[0].time).toBe('15:15');
  });

  it('format docx memakai DocxExportService', async () => {
    const file = await service.exportMonth(userId, {
      month: '2026-11',
      format: 'docx',
      tz: 'Asia/Jakarta',
    });
    expect(docx.generate).toHaveBeenCalledTimes(1);
    expect(pdf.generate).not.toHaveBeenCalled();
    expect(file.contentType).toBe(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    expect(file.fileName).toBe('daydone-logbook-2026-11.docx');
  });

  it('nama kosong memakai email sebagai nama pengguna', async () => {
    prisma.$transaction.mockResolvedValue([
      { name: null, email: 'budi@example.com' },
      [],
    ]);
    await service.exportMonth(userId, {
      month: '2026-11',
      format: 'pdf',
      tz: 'UTC',
    });
    expect(pdf.generate.mock.calls[0][0].subtitle).toBe(
      'budi@example.com · 0 entri logbook',
    );
  });
});
