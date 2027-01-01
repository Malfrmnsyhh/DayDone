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
  DEFAULT_SCHEDULE_TIMEZONE,
  MAX_SCHEDULE_DESCRIPTION_LENGTH,
  MAX_SCHEDULE_LOCATION_LENGTH,
  MAX_SCHEDULE_REMINDER_MINUTES,
  MAX_SCHEDULE_TAGS_PER_EVENT,
  MAX_SCHEDULE_TITLE_LENGTH,
  MIN_SCHEDULE_REMINDER_MINUTES,
  SCHEDULE_EVENT_STATUSES,
  createScheduleEventSchema,
  listScheduleEventsQuerySchema,
  updateScheduleEventSchema,
  updateScheduleEventStatusSchema,
  type CreateScheduleEventDto,
  type ListScheduleEventsQuery,
  type ScheduleEvent,
  type UpdateScheduleEventDto,
  type UpdateScheduleEventStatusDto,
} from '@daydone/shared';
import {
  CurrentUser,
  type CurrentUserData,
} from '../common/decorators/current-user.decorator.js';
import { ScheduleService } from './schedule.service.js';

@ApiTags('Schedule')
@ApiBearerAuth('bearer')
@Controller('schedule/events')
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  @Get()
  @ApiOperation({
    summary:
      'Mengambil daftar jadwal kegiatan milik pengguna yang beririsan (overlap) dengan rentang waktu',
  })
  @ApiQuery({
    name: 'from',
    required: true,
    type: String,
    example: '2026-11-01T00:00:00+07:00',
    description: 'Batas awal rentang (ISO 8601 dengan offset/timezone)',
  })
  @ApiQuery({
    name: 'to',
    required: true,
    type: String,
    example: '2026-11-30T23:59:59+07:00',
    description: 'Batas akhir rentang (ISO 8601 dengan offset/timezone, maks. 62 hari dari from)',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: [...SCHEDULE_EVENT_STATUSES],
    description: 'Filter opsional berdasarkan status jadwal',
  })
  @ApiQuery({
    name: 'tagId',
    required: false,
    type: String,
    description: 'Filter opsional berdasarkan UUID tag milik pengguna',
  })
  @ApiResponse({
    status: 200,
    description: 'Daftar jadwal yang overlap dengan rentang waktu (urut startAt menaik)',
  })
  @ApiResponse({ status: 400, description: 'Parameter query tidak valid atau rentang > 62 hari' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  findAll(
    @CurrentUser() user: CurrentUserData,
    @Query({ schema: listScheduleEventsQuerySchema })
    query: ListScheduleEventsQuery,
  ): Promise<ScheduleEvent[]> {
    return this.scheduleService.findAll(user.userId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Membuat jadwal kegiatan baru beserta relasi tag opsional' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['title', 'startAt', 'endAt'],
      properties: {
        title: {
          type: 'string',
          minLength: 1,
          maxLength: MAX_SCHEDULE_TITLE_LENGTH,
          example: 'Daily Standup Tim Backend',
        },
        description: {
          type: 'string',
          nullable: true,
          maxLength: MAX_SCHEDULE_DESCRIPTION_LENGTH,
          example: 'Sinkronisasi progres sprint dan blocker API',
        },
        location: {
          type: 'string',
          nullable: true,
          maxLength: MAX_SCHEDULE_LOCATION_LENGTH,
          example: 'Google Meet / Ruang Rapat 2',
        },
        startAt: {
          type: 'string',
          format: 'date-time',
          example: '2026-11-10T09:00:00+07:00',
        },
        endAt: {
          type: 'string',
          format: 'date-time',
          example: '2026-11-10T10:00:00+07:00',
        },
        timezone: {
          type: 'string',
          default: DEFAULT_SCHEDULE_TIMEZONE,
          example: DEFAULT_SCHEDULE_TIMEZONE,
        },
        allDay: {
          type: 'boolean',
          default: false,
        },
        tagIds: {
          type: 'array',
          items: { type: 'string', format: 'uuid' },
          maxItems: MAX_SCHEDULE_TAGS_PER_EVENT,
          default: [],
        },
        reminderMinutes: {
          type: 'integer',
          nullable: true,
          minimum: MIN_SCHEDULE_REMINDER_MINUTES,
          maximum: MAX_SCHEDULE_REMINDER_MINUTES,
          example: 15,
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Jadwal kegiatan berhasil dibuat' })
  @ApiResponse({ status: 400, description: 'Validasi input atau rentang waktu gagal' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({
    status: 404,
    description: 'Tag tidak ditemukan atau bukan milik pengguna (SCHEDULE_TAG_NOT_FOUND)',
  })
  create(
    @CurrentUser() user: CurrentUserData,
    @Body({ schema: createScheduleEventSchema }) dto: CreateScheduleEventDto,
  ): Promise<ScheduleEvent> {
    return this.scheduleService.create(user.userId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Mengambil detail satu jadwal kegiatan milik pengguna' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Detail jadwal kegiatan' })
  @ApiResponse({ status: 400, description: 'Format UUID tidak valid' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({
    status: 404,
    description: 'Jadwal tidak ditemukan (SCHEDULE_EVENT_NOT_FOUND)',
  })
  findOne(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ScheduleEvent> {
    return this.scheduleService.findOne(user.userId, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Memperbarui sebagian field jadwal kegiatan (minimal satu field)',
  })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          minLength: 1,
          maxLength: MAX_SCHEDULE_TITLE_LENGTH,
        },
        description: {
          type: 'string',
          nullable: true,
          maxLength: MAX_SCHEDULE_DESCRIPTION_LENGTH,
        },
        location: {
          type: 'string',
          nullable: true,
          maxLength: MAX_SCHEDULE_LOCATION_LENGTH,
        },
        startAt: { type: 'string', format: 'date-time' },
        endAt: { type: 'string', format: 'date-time' },
        timezone: { type: 'string' },
        allDay: { type: 'boolean' },
        tagIds: {
          type: 'array',
          items: { type: 'string', format: 'uuid' },
          maxItems: MAX_SCHEDULE_TAGS_PER_EVENT,
        },
        reminderMinutes: {
          type: 'integer',
          nullable: true,
          minimum: MIN_SCHEDULE_REMINDER_MINUTES,
          maximum: MAX_SCHEDULE_REMINDER_MINUTES,
        },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Jadwal kegiatan berhasil diperbarui' })
  @ApiResponse({
    status: 400,
    description: 'Validasi input atau pasangan waktu final (endAt <= startAt / > 31 hari) gagal',
  })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({
    status: 404,
    description:
      'Jadwal tidak ditemukan (SCHEDULE_EVENT_NOT_FOUND) atau tag bukan milik pengguna (SCHEDULE_TAG_NOT_FOUND)',
  })
  update(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateScheduleEventSchema }) dto: UpdateScheduleEventDto,
  ): Promise<ScheduleEvent> {
    return this.scheduleService.update(user.userId, id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Mengubah status jadwal kegiatan (SCHEDULED, DONE, atau CANCELLED)',
  })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['status'],
      properties: {
        status: {
          type: 'string',
          enum: [...SCHEDULE_EVENT_STATUSES],
          example: 'DONE',
        },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Status jadwal berhasil diperbarui' })
  @ApiResponse({ status: 400, description: 'Status atau UUID tidak valid' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({
    status: 404,
    description: 'Jadwal tidak ditemukan (SCHEDULE_EVENT_NOT_FOUND)',
  })
  updateStatus(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateScheduleEventStatusSchema })
    dto: UpdateScheduleEventStatusDto,
  ): Promise<ScheduleEvent> {
    return this.scheduleService.updateStatus(user.userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Menghapus jadwal kegiatan beserta relasi tag pivot (cascade)',
  })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Jadwal kegiatan berhasil dihapus' })
  @ApiResponse({ status: 400, description: 'Format UUID tidak valid' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({
    status: 404,
    description: 'Jadwal tidak ditemukan (SCHEDULE_EVENT_NOT_FOUND)',
  })
  remove(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.scheduleService.remove(user.userId, id);
  }
}