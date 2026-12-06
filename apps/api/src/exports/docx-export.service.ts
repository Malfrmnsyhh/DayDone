import { Injectable } from '@nestjs/common';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { ExportDocumentModel, ExportRow } from './export.types.js';

const FONT = 'Arial';
const BODY_SIZE = 18; // half-point -> 9pt
const BORDER = { style: BorderStyle.SINGLE, size: 4, color: 'D1D5DB' };
const BORDERS = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER };

// Lebar kolom dalam dxa (1/20 pt); total 9638 = A4 dengan margin 2 cm.
const COLUMN_WIDTHS = [560, 1000, 1700, 700, 4838, 840];
const TABLE_WIDTH = COLUMN_WIDTHS.reduce((sum, width) => sum + width, 0);
const HEADERS = ['No', 'Hari', 'Tanggal', 'Jam', 'Uraian Kegiatan', 'Foto'];

type Align = (typeof AlignmentType)[keyof typeof AlignmentType];

/** Generator DOCX murni-JS (paket `docx`). */
@Injectable()
export class DocxExportService {
  generate(model: ExportDocumentModel): Promise<Buffer> {
    const document = new Document({
      creator: 'DayDone',
      title: model.title,
      styles: { default: { document: { run: { font: FONT, size: BODY_SIZE } } } },
      sections: [
        {
          properties: {
            page: {
              size: { width: 11906, height: 16838 },
              margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 },
            },
          },
          footers: { default: buildFooter() },
          children: [
            new Paragraph({
              spacing: { after: 60 },
              children: [
                new TextRun({ text: model.title, bold: true, size: 32 }),
              ],
            }),
            new Paragraph({
              spacing: { after: 240 },
              children: [
                new TextRun({
                  text: model.subtitle,
                  size: 18,
                  color: '6B7280',
                }),
              ],
            }),
            buildTable(model),
          ],
        },
      ],
    });
    return Packer.toBuffer(document);
  }
}

function buildFooter(): Footer {
  const small = { size: 16, color: '6B7280' };
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text: 'Halaman ', ...small }),
          new TextRun({ children: [PageNumber.CURRENT], ...small }),
          new TextRun({ text: ' dari ', ...small }),
          new TextRun({ children: [PageNumber.TOTAL_PAGES], ...small }),
        ],
      }),
    ],
  });
}

function cell(
  paragraphs: Paragraph[],
  width: number,
  options: { shading?: string; columnSpan?: number } = {},
): TableCell {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    columnSpan: options.columnSpan,
    borders: BORDERS,
    margins: { top: 60, bottom: 60, left: 80, right: 80 },
    shading: options.shading
      ? { fill: options.shading, type: 'clear', color: 'auto' }
      : undefined,
    children: paragraphs,
  });
}

function textParagraph(
  text: string,
  options: { align?: Align; bold?: boolean; italics?: boolean; color?: string },
): Paragraph {
  return new Paragraph({
    alignment: options.align ?? AlignmentType.LEFT,
    children: [
      new TextRun({
        text,
        bold: options.bold,
        italics: options.italics,
        color: options.color,
      }),
    ],
  });
}

/** Setiap baris '\\n' menjadi satu paragraf agar baris baru tetap terjaga. */
function descriptionParagraphs(description: string): Paragraph[] {
  return description
    .split('\n')
    .map((line) => textParagraph(line, { align: AlignmentType.LEFT }));
}

function buildRow(row: ExportRow): TableRow {
  const center = AlignmentType.CENTER;
  return new TableRow({
    cantSplit: false,
    children: [
      cell([textParagraph(String(row.no), { align: center })], COLUMN_WIDTHS[0]),
      cell([textParagraph(row.day, {})], COLUMN_WIDTHS[1]),
      cell([textParagraph(row.date, {})], COLUMN_WIDTHS[2]),
      cell([textParagraph(row.time, { align: center })], COLUMN_WIDTHS[3]),
      cell(descriptionParagraphs(row.description), COLUMN_WIDTHS[4]),
      cell([textParagraph(row.photos, { align: center })], COLUMN_WIDTHS[5]),
    ],
  });
}

function buildTable(model: ExportDocumentModel): Table {
  const header = new TableRow({
    tableHeader: true, // Word mengulang baris ini di setiap halaman baru
    cantSplit: true,
    children: HEADERS.map((label, index) =>
      cell(
        [textParagraph(label, { align: AlignmentType.CENTER, bold: true })],
        COLUMN_WIDTHS[index],
        { shading: 'F3F4F6' },
      ),
    ),
  });

  const body =
    model.rows.length === 0
      ? [
          new TableRow({
            children: [
              cell(
                [
                  textParagraph(model.emptyMessage, {
                    align: AlignmentType.CENTER,
                    italics: true,
                    color: '6B7280',
                  }),
                ],
                TABLE_WIDTH,
                { columnSpan: HEADERS.length },
              ),
            ],
          }),
        ]
      : model.rows.map(buildRow);

  return new Table({
    width: { size: TABLE_WIDTH, type: WidthType.DXA },
    columnWidths: COLUMN_WIDTHS,
    rows: [header, ...body],
  });
}
