import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  createInternshipPeriodSchema,
  updateInternshipPeriodSchema,
  type CreateInternshipPeriodDto,
  type InternshipPeriod,
  type UpdateInternshipPeriodDto,
} from '@daydone/shared';
import {
  CurrentUser,
  type CurrentUserData,
} from '../common/decorators/current-user.decorator.js';
import { CalendarPeriodsService } from './calendar-periods.service.js';

@ApiTags('Calendar')
@ApiBearerAuth('bearer')
@Controller('calendar/periods')
export class CalendarPeriodsController {
  constructor(private readonly periodsService: CalendarPeriodsService) {}

  @Get()
  @ApiOperation({
    summary: 'Mengambil daftar riwayat periode magang milik pengguna',
  })
  @ApiResponse({
    status: 200,
    description: 'Daftar periode magang (periode aktif di urutan pertama)',
  })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  listPeriods(@CurrentUser() user: CurrentUserData): Promise<InternshipPeriod[]> {
    return this.periodsService.listPeriods(user.userId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Membuat periode magang baru (anti tumpang tindih & satu periode aktif)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name', 'startDate', 'endDate'],
      properties: {
        name: { type: 'string', example: 'Magang Semester 7', maxLength: 100 },
        institution: {
          type: 'string',
          nullable: true,
          example: 'PT Teknologi Nusantara',
          maxLength: 120,
        },
        startDate: { type: 'string', example: '2026-09-01' },
        endDate: { type: 'string', example: '2026-12-31' },
        workdays: {
          type: 'array',
          items: { type: 'integer', minimum: 0, maximum: 6 },
          example: [1, 2, 3, 4, 5],
        },
        targetLogCount: { type: 'integer', nullable: true, example: 80 },
        isActive: { type: 'boolean', default: true },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Periode magang berhasil dibuat' })
  @ApiResponse({ status: 400, description: 'Validasi input gagal' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({
    status: 409,
    description: 'Rentang tanggal tumpang tindih (CALENDAR_PERIOD_OVERLAP)',
  })
  createPeriod(
    @CurrentUser() user: CurrentUserData,
    @Body({ schema: createInternshipPeriodSchema })
    dto: CreateInternshipPeriodDto,
  ): Promise<InternshipPeriod> {
    return this.periodsService.createPeriod(user.userId, dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary:
      'Memperbarui periode magang (mengaktifkan satu periode menonaktifkan periode aktif lain secara transaksional)',
  })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', maxLength: 100 },
        institution: { type: 'string', nullable: true, maxLength: 120 },
        startDate: { type: 'string', example: '2026-09-01' },
        endDate: { type: 'string', example: '2026-12-31' },
        workdays: {
          type: 'array',
          items: { type: 'integer', minimum: 0, maximum: 6 },
        },
        targetLogCount: { type: 'integer', nullable: true },
        isActive: { type: 'boolean' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Periode magang berhasil diperbarui' })
  @ApiResponse({ status: 400, description: 'Validasi input gagal' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({
    status: 404,
    description: 'Periode tidak ditemukan (CALENDAR_PERIOD_NOT_FOUND)',
  })
  @ApiResponse({
    status: 409,
    description: 'Rentang tanggal tumpang tindih (CALENDAR_PERIOD_OVERLAP)',
  })
  updatePeriod(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateInternshipPeriodSchema })
    dto: UpdateInternshipPeriodDto,
  ): Promise<InternshipPeriod> {
    return this.periodsService.updatePeriod(user.userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Menghapus periode magang beserta status tanggal di dalamnya',
  })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Periode berhasil dihapus' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({
    status: 404,
    description: 'Periode tidak ditemukan (CALENDAR_PERIOD_NOT_FOUND)',
  })
  deletePeriod(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.periodsService.deletePeriod(user.userId, id);
  }
}
