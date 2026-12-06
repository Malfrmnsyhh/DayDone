import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import type { ExportDocumentModel, ExportRow } from './export.types.js';

const MARGIN = 40;
const PAD = 4;
const FONT_SIZE = 9;
const LINE_GAP = 1;
const FOOTER_RESERVE = 26;
const BORDER_COLOR = '#D1D5DB';
const HEADER_FILL = '#F3F4F6';
const TEXT_COLOR = '#111827';
const MUTED_COLOR = '#6B7280';

type ColumnKey = 'no' | 'day' | 'date' | 'time' | 'description' | 'photos';
type CellValues = Record<ColumnKey, string>;

interface Column {
  key: ColumnKey;
  label: string;
  width: number;
  align: 'left' | 'center';
}

// A4 = 595.28pt; lebar konten = 595.28 - 2 * MARGIN = 515.28pt.
const CONTENT_WIDTH = 595.28 - 2 * MARGIN;
const FIXED_WIDTH = 28 + 55 + 92 + 38 + 44;
const COLUMNS: Column[] = [
  { key: 'no', label: 'No', width: 28, align: 'center' },
  { key: 'day', label: 'Hari', width: 55, align: 'left' },
  { key: 'date', label: 'Tanggal', width: 92, align: 'left' },
  { key: 'time', label: 'Jam', width: 38, align: 'center' },
  {
    key: 'description',
    label: 'Uraian Kegiatan',
    width: CONTENT_WIDTH - FIXED_WIDTH,
    align: 'left',
  },
  { key: 'photos', label: 'Foto', width: 44, align: 'center' },
];
const DESC_COLUMN = COLUMNS[4];

/**
 * Generator PDF murni-JS (pdfkit, font standar bawaan, tanpa biner eksternal).
 *
 * ponytail: font standar Helvetica hanya mencakup Latin (WinAnsi); emoji/aksara
 * non-Latin tampil sebagai pengganti. Upgrade: sematkan font TTF (mis. Inter).
 */
@Injectable()
export class PdfExportService {
  generate(model: ExportDocumentModel): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
        bufferPages: true,
        info: { Title: model.title, Author: 'DayDone', Creator: 'DayDone' },
      });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      try {
        new PdfTableRenderer(doc).render(model);
        doc.end();
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  }
}

class PdfTableRenderer {
  private readonly contentBottom: number;
  private readonly headerHeight: number;
  private y = MARGIN;

  constructor(private readonly doc: PDFKit.PDFDocument) {
    this.contentBottom = doc.page.height - MARGIN - FOOTER_RESERVE;
    this.headerHeight = this.lineHeight() + 2 * PAD;
  }

  render(model: ExportDocumentModel): void {
    const { doc } = this;
    doc
      .font('Helvetica-Bold')
      .fontSize(16)
      .fillColor(TEXT_COLOR)
      .text(model.title, MARGIN, MARGIN, { width: CONTENT_WIDTH });
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor(MUTED_COLOR)
      .text(model.subtitle, MARGIN, doc.y + 2, { width: CONTENT_WIDTH });
    this.y = this.drawHeader(doc.y + 12);

    if (model.rows.length === 0) {
      const height = this.measure(model.emptyMessage, CONTENT_WIDTH) + 2 * PAD + 6;
      this.drawCell(MARGIN, this.y, CONTENT_WIDTH, height, model.emptyMessage, {
        align: 'center',
        italic: true,
      });
    } else {
      for (const row of model.rows) this.renderRow(row);
    }
    this.drawFooters();
  }

  private setBody(): void {
    this.doc.font('Helvetica').fontSize(FONT_SIZE).fillColor(TEXT_COLOR);
  }

  private measure(text: string, width: number): number {
    this.setBody();
    return this.doc.heightOfString(text, {
      width: width - 2 * PAD,
      lineGap: LINE_GAP,
    });
  }

  private lineHeight(): number {
    this.setBody();
    return this.doc.heightOfString('Ag', { width: 200, lineGap: LINE_GAP });
  }

  private drawCell(
    x: number,
    y: number,
    width: number,
    height: number,
    text: string,
    options: { align: 'left' | 'center'; header?: boolean; italic?: boolean },
  ): void {
    const { doc } = this;
    doc.lineWidth(0.5);
    if (options.header) {
      doc.rect(x, y, width, height).fillAndStroke(HEADER_FILL, BORDER_COLOR);
      doc.font('Helvetica-Bold').fontSize(FONT_SIZE).fillColor(TEXT_COLOR);
    } else {
      doc.rect(x, y, width, height).stroke(BORDER_COLOR);
      doc
        .font(options.italic ? 'Helvetica-Oblique' : 'Helvetica')
        .fontSize(FONT_SIZE)
        .fillColor(options.italic ? MUTED_COLOR : TEXT_COLOR);
    }
    if (text) {
      doc.text(text, x + PAD, y + PAD, {
        width: width - 2 * PAD,
        align: options.align,
        lineGap: LINE_GAP,
      });
    }
  }

  private drawHeader(y: number): number {
    let x = MARGIN;
    for (const column of COLUMNS) {
      this.drawCell(x, y, column.width, this.headerHeight, column.label, {
        align: 'center',
        header: true,
      });
      x += column.width;
    }
    return y + this.headerHeight;
  }

  private drawRow(values: CellValues, height: number): void {
    let x = MARGIN;
    for (const column of COLUMNS) {
      this.drawCell(x, this.y, column.width, height, values[column.key], {
        align: column.align,
      });
      x += column.width;
    }
    this.y += height;
  }

  /** Halaman baru + ulangi header tabel. */
  private newPage(): void {
    this.doc.addPage();
    this.y = this.drawHeader(MARGIN);
  }

  private toValues(row: ExportRow): CellValues {
    return { ...row, no: String(row.no) };
  }

  private renderRow(row: ExportRow): void {
    const values = this.toValues(row);
    const metaHeight = Math.max(
      ...COLUMNS.filter((c) => c !== DESC_COLUMN).map((c) =>
        this.measure(values[c.key], c.width),
      ),
    );
    const fullHeight =
      Math.max(metaHeight, this.measure(row.description, DESC_COLUMN.width)) +
      2 * PAD;
    const pageCapacity = this.contentBottom - (MARGIN + this.headerHeight);

    if (fullHeight > this.contentBottom - this.y && fullHeight <= pageCapacity) {
      this.newPage();
    }
    if (fullHeight <= this.contentBottom - this.y) {
      this.drawRow(values, fullHeight);
      return;
    }
    this.renderOversizedRow(values, metaHeight);
  }

  /** Baris lebih tinggi dari satu halaman: pecah uraian lintas halaman. */
  private renderOversizedRow(values: CellValues, metaHeight: number): void {
    const minChunk = Math.max(metaHeight, 3 * this.lineHeight()) + 2 * PAD;
    const fit = (text: string) => this.measure(text, DESC_COLUMN.width);
    let remaining = values.description;
    let first = true;
    for (;;) {
      if (this.contentBottom - this.y < minChunk) this.newPage();
      const available = this.contentBottom - this.y - 2 * PAD;
      const [chunk, rest] =
        fit(remaining) <= available
          ? [remaining, '']
          : splitToFit(remaining, available, fit);

      const cells: CellValues = first
        ? { ...values, description: chunk }
        : {
            no: values.no,
            day: '(lanjutan)',
            date: '',
            time: '',
            description: chunk,
            photos: '',
          };
      const height = Math.max(first ? metaHeight : 0, fit(chunk)) + 2 * PAD;
      this.drawRow(cells, height);
      first = false;
      if (!rest) return;
      remaining = rest;
      this.newPage();
    }
  }

  /** Nomor halaman "Halaman X dari Y" di tengah-bawah setiap halaman. */
  private drawFooters(): void {
    const { doc } = this;
    const range = doc.bufferedPageRange();
    const footerY = doc.page.height - MARGIN - FOOTER_RESERVE + 14;
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(range.start + i);
      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor(MUTED_COLOR)
        .text(`Halaman ${i + 1} dari ${range.count}`, MARGIN, footerY, {
          width: CONTENT_WIDTH,
          align: 'center',
          lineBreak: false,
        });
    }
  }
}

/**
 * Memotong teks ke prefiks terpanjang yang tingginya <= maxHeight (pencarian
 * biner), lebih disukai di spasi/baris baru. Mengembalikan [potongan, sisa].
 */
function splitToFit(
  text: string,
  maxHeight: number,
  measureText: (value: string) => number,
): [string, string] {
  let low = 1;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (measureText(text.slice(0, mid)) <= maxHeight) low = mid;
    else high = mid - 1;
  }
  let cut = low;
  if (cut < text.length) {
    const boundary = Math.max(
      text.lastIndexOf(' ', cut),
      text.lastIndexOf('\n', cut),
    );
    if (boundary > cut * 0.5) cut = boundary;
  }
  const chunk = text.slice(0, cut).trimEnd();
  if (!chunk) return [text.slice(0, low), text.slice(low)];
  return [chunk, text.slice(cut).replace(/^[ \n]+/, '')];
}
