import { Module } from '@nestjs/common';
import { DocxExportService } from './docx-export.service.js';
import { ExportsController } from './exports.controller.js';
import { ExportsService } from './exports.service.js';
import { PdfExportService } from './pdf-export.service.js';

@Module({
  controllers: [ExportsController],
  providers: [ExportsService, PdfExportService, DocxExportService],
})
export class ExportsModule {}
