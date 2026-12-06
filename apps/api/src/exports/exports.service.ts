import { Injectable } from '@nestjs/common';
import {
  EXPORT_CONTENT_TYPES,
  buildExportFileName,
  type ExportLogsQuery,
} from '@daydone/shared';
import { getMonthDateRange } from '../common/date.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { DocxExportService } from './docx-export.service.js';
import { buildExportDocumentModel } from './export-formatter.js';
import type { ExportFile } from './export.types.js';
import { PdfExportService } from './pdf-export.service.js';

@Injectable()
export class ExportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pdf: PdfExportService,
    private readonly docx: DocxExportService,
  ) {}

  /**
   * Membuat rekap logbook satu bulan milik `userId`. Maksimal 31 entri
   * (unik per user+tanggal), jadi cukup dimuat penuh di memori.
   */
  async exportMonth(
    userId: string,
    query: ExportLogsQuery,
  ): Promise<ExportFile> {
    const { start, end } = getMonthDateRange(query.month);

    const [user, logs] = await this.prisma.$transaction([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true },
      }),
      this.prisma.logEntry.findMany({
        where: { userId, date: { gte: start, lt: end } },
        orderBy: { date: 'asc' },
        select: {
          date: true,
          description: true,
          createdAt: true,
          _count: { select: { attachments: true } },
        },
      }),
    ]);

    const model = buildExportDocumentModel({
      month: query.month,
      userName: user?.name?.trim() || user?.email || 'Pengguna',
      tz: query.tz,
      logs,
    });

    const buffer =
      query.format === 'pdf'
        ? await this.pdf.generate(model)
        : await this.docx.generate(model);

    return {
      buffer,
      format: query.format,
      contentType: EXPORT_CONTENT_TYPES[query.format],
      fileName: buildExportFileName(query.month, query.format),
    };
  }
}
