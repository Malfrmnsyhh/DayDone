import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { DocxExportService } from './docx-export.service.js';
import type { ExportDocumentModel, ExportRow } from './export.types.js';

const service = new DocxExportService();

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

async function readParts(buffer: Buffer) {
  const files = unzipSync(new Uint8Array(buffer));
  return {
    names: Object.keys(files),
    document: strFromU8(files['word/document.xml']),
    footers: Object.entries(files)
      .filter(([name]) => name.startsWith('word/footer'))
      .map(([, data]) => strFromU8(data))
      .join(''),
  };
}

describe('DocxExportService', () => {
  it('menghasilkan ZIP/DOCX valid (magic bytes PK) dengan document.xml', async () => {
    const buffer = await service.generate(model([row(1, 'Rapat harian')]));
    expect(buffer.subarray(0, 2).toString('latin1')).toBe('PK');
    const { names, document } = await readParts(buffer);
    expect(names).toContain('word/document.xml');
    expect(document).toContain('Log Kegiatan — November 2026');
    expect(document).toContain('Budi · 1 entri logbook');
  });

  it('memuat header kolom dan data baris, header tabel diulang tiap halaman', async () => {
    const { document } = await readParts(
      await service.generate(model([row(1, 'Rapat harian'), row(2, 'Testing')])),
    );
    for (const label of ['No', 'Hari', 'Tanggal', 'Jam', 'Uraian Kegiatan', 'Foto']) {
      expect(document).toContain(`>${label}<`);
    }
    expect(document).toContain('w:tblHeader');
    expect(document).toContain('2 November 2026');
    expect(document).toContain('15:15');
    expect(document).toContain('2 foto');
    expect(document).toContain('>-<');
  });

  it('baris baru pada uraian menjadi paragraf terpisah', async () => {
    const { document } = await readParts(
      await service.generate(model([row(1, 'Baris A\nBaris B\n\nBaris D')])),
    );
    for (const text of ['Baris A', 'Baris B', 'Baris D']) {
      expect(document).toContain(`>${text}<`);
    }
  });

  it('bulan kosong: satu baris penuh berisi pesan', async () => {
    const buffer = await service.generate(model([]));
    expect(buffer.subarray(0, 2).toString('latin1')).toBe('PK');
    const { document } = await readParts(buffer);
    expect(document).toContain('Belum ada catatan logbook pada bulan ini.');
    expect(document).toContain('w:gridSpan');
  });

  it('footer memuat nomor halaman (PAGE dan NUMPAGES)', async () => {
    const { footers } = await readParts(await service.generate(model([])));
    expect(footers).toContain('PAGE');
    expect(footers).toContain('NUMPAGES');
  });

  it('teks 5.000 karakter dan karakter XML khusus tetap valid', async () => {
    const long = 'Uraian <&> "panjang" '.repeat(300).slice(0, 5000);
    const buffer = await service.generate(model([row(1, long)]));
    const { document } = await readParts(buffer);
    expect(document).toContain('Uraian &lt;&amp;&gt;');
    // eslint-disable-next-line no-control-regex
    expect(document).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/);
  });
});
