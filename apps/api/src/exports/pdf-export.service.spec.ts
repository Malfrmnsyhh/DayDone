import { describe, expect, it } from 'vitest';
import type { ExportDocumentModel, ExportRow } from './export.types.js';
import { PdfExportService } from './pdf-export.service.js';

const service = new PdfExportService();

function row(no: number, description: string): ExportRow {
  return {
    no,
    day: 'Senin',
    date: '2 November 2026',
    time: '15:15',
    description,
    photos: no % 2 === 0 ? '-' : '2 foto',
  };
}

function model(rows: ExportRow[]): ExportDocumentModel {
  return {
    title: 'Log Kegiatan — November 2026',
    subtitle: `Budi · ${rows.length} entri logbook`,
    rows,
    emptyMessage: 'Belum ada catatan logbook pada bulan ini.',
  };
}

const pageCount = (buffer: Buffer): number =>
  (buffer.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;

describe('PdfExportService', () => {
  it('menghasilkan PDF valid (%PDF- ... %%EOF) untuk beberapa entri', async () => {
    const buffer = await service.generate(
      model([row(1, 'Rapat harian\nMengerjakan fitur'), row(2, 'Testing')]),
    );
    expect(buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(buffer.toString('latin1').trimEnd().endsWith('%%EOF')).toBe(true);
    expect(pageCount(buffer)).toBe(1);
  });

  it('bulan kosong tetap menghasilkan 1 halaman PDF valid', async () => {
    const buffer = await service.generate(model([]));
    expect(buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pageCount(buffer)).toBe(1);
  });

  it('deskripsi 5.000 karakter multi-baris dipecah lintas halaman', async () => {
    const long = Array.from(
      { length: 100 },
      (_, i) => `Baris ke-${i + 1}: ${'kata '.repeat(9)}`.trim(),
    )
      .join('\n')
      .slice(0, 5000);
    const buffer = await service.generate(model([row(1, long)]));
    expect(buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pageCount(buffer)).toBeGreaterThanOrEqual(2);
  });

  it('kata 5.000 karakter tanpa spasi tidak membuat loop/crash', async () => {
    const buffer = await service.generate(model([row(1, 'x'.repeat(5000))]));
    expect(buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pageCount(buffer)).toBeGreaterThanOrEqual(2);
  });

  it('banyak baris memicu page-break dan tetap valid', async () => {
    const rows = Array.from({ length: 31 }, (_, i) =>
      row(i + 1, `Kegiatan hari ke-${i + 1}. ${'Detail pekerjaan. '.repeat(30)}`),
    );
    const buffer = await service.generate(model(rows));
    expect(buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pageCount(buffer)).toBeGreaterThanOrEqual(3);
  });

  it('31 entri @ 5.000 karakter selesai dan valid', async () => {
    const rows = Array.from({ length: 31 }, (_, i) =>
      row(i + 1, 'Uraian panjang yang berulang. '.repeat(200).slice(0, 5000)),
    );
    const buffer = await service.generate(model(rows));
    expect(buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pageCount(buffer)).toBeGreaterThan(31);
  }, 30_000);

  it('kegagalan generator me-reject Promise, tidak menggantung', async () => {
    await expect(
      service.generate({ title: 'x', subtitle: 'y' } as ExportDocumentModel),
    ).rejects.toBeInstanceOf(Error);
  });

  it('karakter di luar Latin (emoji/CJK) tidak membuat generator error', async () => {
    const buffer = await service.generate(
      model([row(1, 'Selesai 🎉 日本語 — “kutip” café')]),
    );
    expect(buffer.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  });
});
