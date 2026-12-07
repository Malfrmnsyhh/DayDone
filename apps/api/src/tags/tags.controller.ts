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
  TAG_COLORS,
  createTagSchema,
  updateTagSchema,
  type CreateTagDto,
  type TagItem,
  type UpdateTagDto,
} from '@daydone/shared';
import {
  CurrentUser,
  type CurrentUserData,
} from '../common/decorators/current-user.decorator.js';
import { TagsService } from './tags.service.js';

@ApiTags('Tags')
@ApiBearerAuth('bearer')
@Controller('tags')
export class TagsController {
  constructor(private readonly tagsService: TagsService) {}

  @Get()
  @ApiOperation({
    summary: 'Mengambil daftar tag milik user beserta jumlah logbook (logCount)',
  })
  @ApiResponse({
    status: 200,
    description: 'Daftar tag milik user, diurutkan menurut nama',
  })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  findAll(@CurrentUser() user: CurrentUserData): Promise<TagItem[]> {
    return this.tagsService.findAll(user.userId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Membuat tag baru (maks. 30 tag per user)' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string', example: 'Fix Bug', minLength: 1, maxLength: 30 },
        color: { type: 'string', enum: [...TAG_COLORS], default: 'periwinkle' },
        keywords: {
          type: 'array',
          items: { type: 'string' },
          maxItems: 15,
          example: ['fix', 'bug', 'perbaiki'],
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Tag berhasil dibuat' })
  @ApiResponse({ status: 400, description: 'Validasi input gagal' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({
    status: 409,
    description: 'Slug duplikat (TAG_NAME_CONFLICT) atau batas 30 tag (TAG_LIMIT_REACHED)',
  })
  create(
    @CurrentUser() user: CurrentUserData,
    @Body({ schema: createTagSchema }) dto: CreateTagDto,
  ): Promise<TagItem> {
    return this.tagsService.create(user.userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Memperbarui nama, warna, atau kata kunci tag' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', minLength: 1, maxLength: 30 },
        color: { type: 'string', enum: [...TAG_COLORS] },
        keywords: { type: 'array', items: { type: 'string' }, maxItems: 15 },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Tag berhasil diperbarui' })
  @ApiResponse({ status: 400, description: 'Validasi input gagal' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({ status: 404, description: 'Tag tidak ditemukan (TAG_NOT_FOUND)' })
  @ApiResponse({ status: 409, description: 'Slug duplikat (TAG_NAME_CONFLICT)' })
  update(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateTagSchema }) dto: UpdateTagDto,
  ): Promise<TagItem> {
    return this.tagsService.update(user.userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Menghapus tag tanpa menghapus logbook yang pernah memakainya',
  })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Tag berhasil dihapus' })
  @ApiResponse({ status: 401, description: 'Access token tidak valid' })
  @ApiResponse({ status: 404, description: 'Tag tidak ditemukan (TAG_NOT_FOUND)' })
  remove(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.tagsService.remove(user.userId, id);
  }
}
