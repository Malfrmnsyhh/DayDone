import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  CALENDAR_DAY_STATUS_TYPES,
  calendarOverviewQuerySchema,
  dateParamSchema,
  listCalendarDayStatusesQuerySchema,
  upsertCalendarDayStatusSchema,
  type CalendarDayStatus,
  type CalendarOverview,
  type CalendarOverviewQuery,
  type DateParam,
  type ListCalendarDayStatusesQuery,
  type UpsertCalendarDayStatusDto,
} from '@daydone/shared';
import {
  CurrentUser,
  type CurrentUserData,
} from '../common/decorators/current-user.decorator.js';
import { CalendarDaysService } from './calendar-days.service.js';

@ApiTags('Calendar')
@ApiBearerAuth('bearer')
@Controller('calendar')
export class CalendarDaysController {
  constructor(private readonly daysService: CalendarDaysService) {}

  @Get('day-statuses')
  @ApiOperation({
    summary:
      'Mengambil daftar status khusus tanggal milik pengguna dalam rentang maksimal 366 hari',
  })
  @ApiQuery({ name: 'from', required: true, type: String, example: '2026-11-01' })
  @ApiQuery({ name: 'to', required: true, type: String, example: '2026-11-30' })
  @ApiResponse({ status: 200, description: 'Daftar status tanggal dalam rentang' })
  @ApiResponse({ status: 400, description: 'Format tanggal atau rentang > 366 hari tidak valid' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  listDayStatuses(
    @CurrentUser() user: CurrentUserData,
    @Query({ schema: listCalendarDayStatusesQuerySchema })
    query: ListCalendarDayStatusesQuery,
  ): Promise<CalendarDayStatus[]> {
    return this.daysService.listDayStatuses(user.userId, query);
  }

  @Put('day-statuses/:date')
  @ApiOperation({
    summary:
      'Membuat atau memperbarui (upsert) status khusus pada satu tanggal dalam periode magang',
  })
  @ApiParam({ name: 'date', type: String, example: '2026-11-10' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['status'],
      properties: {
        status: { type: 'string', enum: [...CALENDAR_DAY_STATUS_TYPES] },
        note: { type: 'string', nullable: true, maxLength: 200, example: 'Libur nasional' },
        periodId: { type: 'string', format: 'uuid' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Status tanggal berhasil disimpan' })
  @ApiResponse({
    status: 400,
    description:
      'Tanggal di luar periode (CALENDAR_DATE_OUT_OF_PERIOD), belum ada periode aktif (CALENDAR_NO_ACTIVE_PERIOD), atau input tidak valid',
  })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({
    status: 404,
    description: 'periodId tidak ditemukan atau bukan milik pengguna (CALENDAR_PERIOD_NOT_FOUND)',
  })
  upsertDayStatus(
    @CurrentUser() user: CurrentUserData,
    @Param({ schema: dateParamSchema }) params: DateParam,
    @Body({ schema: upsertCalendarDayStatusSchema })
    dto: UpsertCalendarDayStatusDto,
  ): Promise<CalendarDayStatus> {
    return this.daysService.upsertDayStatus(user.userId, params.date, dto);
  }

  @Delete('day-statuses/:date')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      'Menghapus status khusus pada satu tanggal sehingga kembali mengikuti aturan hari kerja rutin',
  })
  @ApiParam({ name: 'date', type: String, example: '2026-11-10' })
  @ApiResponse({ status: 204, description: 'Status tanggal berhasil dihapus' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({
    status: 404,
    description: 'Status tanggal tidak ditemukan (CALENDAR_DAY_STATUS_NOT_FOUND)',
  })
  deleteDayStatus(
    @CurrentUser() user: CurrentUserData,
    @Param({ schema: dateParamSchema }) params: DateParam,
  ): Promise<void> {
    return this.daysService.deleteDayStatus(user.userId, params.date);
  }

  @Get('overview')
  @ApiOperation({
    summary:
      'Mengambil ringkasan Kalender Magang (periode aktif, status bulan, hari kosong, streak, dan progress periode)',
  })
  @ApiQuery({ name: 'month', required: true, type: String, example: '2026-11' })
  @ApiQuery({
    name: 'today',
    required: false,
    type: String,
    example: '2026-11-18',
    description: 'Tanggal lokal hari ini (YYYY-MM-DD)',
  })
  @ApiResponse({
    status: 200,
    description:
      'Ringkasan kalender atau sinyal fallback aman (hasActivePeriod=false) bila belum ada periode aktif',
  })
  @ApiResponse({ status: 400, description: 'Format month/today tidak valid' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  getOverview(
    @CurrentUser() user: CurrentUserData,
    @Query({ schema: calendarOverviewQuerySchema })
    query: CalendarOverviewQuery,
  ): Promise<CalendarOverview> {
    return this.daysService.getOverview(user.userId, query);
  }
}
