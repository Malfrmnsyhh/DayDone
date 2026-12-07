import { Module } from '@nestjs/common';
import { AttachmentsModule } from '../attachments/attachments.module.js';
import { TagsModule } from '../tags/tags.module.js';
import { LogsController } from './logs.controller.js';
import { LogsService } from './logs.service.js';

@Module({
  imports: [AttachmentsModule, TagsModule],
  controllers: [LogsController],
  providers: [LogsService],
})
export class LogsModule {}
