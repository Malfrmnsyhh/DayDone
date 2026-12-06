import { describe, expect, it } from 'vitest';
import { toDbDate } from '../common/date.js';
import {
  EMPTY_MONTH_MESSAGE,
  buildExportDocumentModel,
  buildExportFileName,
  formatDateLabel,
  formatDayName,
  formatMonthLabel,
  formatPhotoLabel,
  formatTimeLabel,
  sanitizeDescription,
} from './export-formatter.js';

describe('export-formatter', () => {
  it('formatMonthLabel: nama bulan Indonesia', () => {
    expect(formatMonthLabel('2026-11')).toBe('November 2026');
    expect(formatMonthLabel('2026-01')).toBe('Januari 2026');
    expect(formatMonthLabel('2026-12')).toBe('Desember 2026');
  });

  it('formatDayName & formatDateLabel: tanggal batas tanpa pergeseran UTC', () => {
    const cases: [string, string, string][] = [
      ['2026-01-01', 'Kamis', '1 Januari 2026'],
      ['2026-12-31', 'Kamis', '31 Desember 2026'],
      ['2028-02-29', 'Selasa', '29 Februari 2028'],
      ['2026-11-02', 'Senin', '2 November 2026'],
      ['2026-11-01', 'Minggu', '1 November 2026'],
      ['2026-11-07', 'Sabtu', '7 November 2026'],
    ];
    for (const [iso, day, label] of cases) {
      expect(formatDayName(toDbDate(iso))).toBe(day);
      expect(formatDateLabel(toDbDate(iso))).toBe(label);
    }
  });

  it('formatTimeLabel: konversi UTC ke zona waktu lain', () => {
    const instant = new Date('2026-11-01T17:30:00.000Z');
    expect(formatTimeLabel(instant, 'Asia/Jakarta')).toBe('00:30');
    expect(formatTimeLabel(instant, 'Asia/Makassar')).toBe('01:30');
    expect(formatTimeLabel(instant, 'Asia/Jayapura')).toBe('02:30');
    expect(formatTimeLabel(instant, 'UTC')).toBe('17:30');
    expect(formatTimeLabel(instant, 'America/New_York')).toBe('12:30');
  });

  it('formatTimeLabel: tengah malam tampil 00:xx, bukan 24:xx', () => {
    expect(
      formatTimeLabel(new Date('2026-11-01T17:05:00.000Z'), 'Asia/Jakarta'),
    ).toBe('00:05');
    expect(formatTimeLabel(new Date('2026-11-01T00:00:00.000Z'), 'UTC')).toBe(
      '00:00',
    );
  });

  it('formatTimeLabel: jam satu digit selalu dua digit', () => {
    expect(
      formatTimeLabel(new Date('2026-11-01T02:07:00.000Z'), 'Asia/Jakarta'),
    ).toBe('09:07');
  });

  it('formatPhotoLabel', () => {
    expect(formatPhotoLabel(0)).toBe('-');
    expect(formatPhotoLabel(1)).toBe('1 foto');
    expect(formatPhotoLabel(5)).toBe('5 foto');
  });

  it('sanitizeDescription: jaga baris baru, buang karakter kontrol', () => {
    expect(sanitizeDescription('a\r\nb\rc\nd')).toBe('a\nb\nc\nd');
    expect(sanitizeDescription('a\tb')).toBe('a b');
    expect(sanitizeDescription('a\u0000b\u001Fc\u007Fd')).toBe('abcd');
    expect(sanitizeDescription('baris 1\n\nbaris 3')).toBe('baris 1\n\nbaris 3');
  });

  it('buildExportFileName', () => {
    expect(buildExportFileName('2026-11', 'pdf')).toBe(
      'daydone-logbook-2026-11.pdf',
    );
    expect(buildExportFileName('2026-11', 'docx')).toBe(
      'daydone-logbook-2026-11.docx',
    );
  });

  it('buildExportDocumentModel: baris, judul, dan subjudul', () => {
    const model = buildExportDocumentModel({
      month: '2026-11',
      userName: 'Budi',
      tz: 'Asia/Jakarta',
      logs: [
        {
          date: toDbDate('2026-11-02'),
          description: 'Rapat\nCoding',
          createdAt: new Date('2026-11-02T08:15:00.000Z'),
          _count: { attachments: 2 },
        },
        {
          date: toDbDate('2026-11-03'),
          description: 'Testing',
          createdAt: new Date('2026-11-03T10:00:00.000Z'),
          _count: { attachments: 0 },
        },
      ],
    });
    expect(model.title).toBe('Log Kegiatan — November 2026');
    expect(model.subtitle).toBe('Budi · 2 entri logbook');
    expect(model.rows).toEqual([
      {
        no: 1,
        day: 'Senin',
        date: '2 November 2026',
        time: '15:15',
        description: 'Rapat\nCoding',
        photos: '2 foto',
      },
      {
        no: 2,
        day: 'Selasa',
        date: '3 November 2026',
        time: '17:00',
        description: 'Testing',
        photos: '-',
      },
    ]);
  });

  it('buildExportDocumentModel: bulan kosong', () => {
    const model = buildExportDocumentModel({
      month: '2026-02',
      userName: 'Budi',
      tz: 'UTC',
      logs: [],
    });
    expect(model.rows).toEqual([]);
    expect(model.subtitle).toBe('Budi · 0 entri logbook');
    expect(model.emptyMessage).toBe(EMPTY_MONTH_MESSAGE);
  });
});
