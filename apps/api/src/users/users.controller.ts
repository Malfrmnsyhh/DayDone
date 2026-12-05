import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  getClearRefreshCookieOptions,
  readCookieConfig,
  REFRESH_COOKIE_NAME,
  type CookieConfig,
} from '../common/cookie.js';
import {
  CurrentUser,
  type CurrentUserData,
} from '../common/decorators/current-user.decorator.js';
import {
  deleteUserSchema,
  type DeleteUserDto,
} from './dto/delete-user.schema.js';
import { UsersService } from './users.service.js';

@ApiTags('Users')
@ApiBearerAuth('bearer')
@Controller('users')
export class UsersController {
  private readonly cookieConfig: CookieConfig;

  constructor(
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
  ) {
    this.cookieConfig = readCookieConfig(this.configService);
  }

  /**
   * Menghapus akun pengguna saat ini secara permanen.
   * Membutuhkan konfirmasi eksplisit { confirm: "HAPUS" }.
   * Membersihkan cookie sesi web dan mengembalikan status 204 No Content.
   */
  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Menghapus akun pengguna dan semua data logbook secara permanen',
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['confirm'],
      properties: {
        confirm: {
          type: 'string',
          enum: ['HAPUS'],
          description: 'Konfirmasi eksplisit penghapusan akun',
        },
      },
    },
  })
  @ApiResponse({
    status: 204,
    description: 'Akun dan data terkait berhasil dihapus',
  })
  @ApiResponse({ status: 400, description: 'Validasi konfirmasi gagal' })
  @ApiResponse({
    status: 401,
    description: 'Access token tidak valid atau kedaluwarsa',
  })
  async deleteMe(
    @CurrentUser() user: CurrentUserData,
    @Body({ schema: deleteUserSchema }) _dto: DeleteUserDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.usersService.deleteMe(user.userId);

    res.clearCookie(
      REFRESH_COOKIE_NAME,
      getClearRefreshCookieOptions(this.cookieConfig),
    );
  }
}
