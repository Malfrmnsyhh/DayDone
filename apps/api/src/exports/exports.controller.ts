import { Controller, Get, Query, Res, StreamableFile } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  EXPORT_CONTENT_TYPES,
  exportLogsQuerySchema,
  type ExportLogsQuery,
} from '@daydone/shared';
import type { Response } from 'express';
import {
  CurrentUser,
  type CurrentUserData,
} from '../common/decorators/current-user.decorator.js';
import { ExportsService } from './exports.service.js';

@ApiTags('Logs')
@ApiBearerAuth('bearer')
@Controller('logs')
export class ExportsController {
  constructor(private readonly exportsService: ExportsService) {}

  @Get('export')
  @ApiOperation({
    summary: 'Mengunduh rekap logbook satu bulan sebagai PDF atau DOCX',
  })
  @ApiQuery({
    name: 'month',
    required: true,
    type: String,
    example: '2026-11',
    description: 'Bulan dalam format YYYY-MM',
  })
  @ApiQuery({
    name: 'format',
    required: true,
    enum: ['pdf', 'docx'],
    description: 'Format berkas ekspor',
  })
  @ApiQuery({
    name: 'tz',
    required: false,
    type: String,
    example: 'Asia/Jakarta',
    description:
      'Zona waktu IANA untuk kolom Jam (default: Asia/Jakarta). Jam diambil dari waktu pembuatan entri.',
  })
  @ApiProduces(EXPORT_CONTENT_TYPES.pdf, EXPORT_CONTENT_TYPES.docx)
  @ApiResponse({
    status: 200,
    description:
      'Berkas rekap (attachment). Bulan tanpa logbook tetap menghasilkan dokumen berisi keterangan kosong.',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiResponse({
    status: 400,
    description: 'Parameter month, format, atau tz tidak valid',
  })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  async export(
    @CurrentUser() user: CurrentUserData,
    @Query({ schema: exportLogsQuerySchema }) query: ExportLogsQuery,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const file = await this.exportsService.exportMonth(user.userId, query);

    // Header dipasang setelah dokumen selesai dibuat: bila pembuatan gagal,
    // client menerima error JSON biasa, bukan berkas setengah jadi.
    res.set({
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    return new StreamableFile(file.buffer, {
      type: file.contentType,
      disposition: `attachment; filename="${file.fileName}"`,
      length: file.buffer.length,
    });
  }
}
