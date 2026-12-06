import { describe, expect, it } from 'vitest';
import {
  createLogSchema,
  exportLogsQuerySchema,
  getMaxAllowedDate,
  listLogsQuerySchema,
  logStatsQuerySchema,
  updateLogSchema,
} from './log.schema.js';

describe('Log Schemas (@daydone/shared)', () => {
  describe('createLogSchema', () => {
    it('menerima payload yang valid', () => {
      const data = {
        date: '2026-06-15',
        description: 'Mengerjakan fitur login',
      };
      const result = createLogSchema.safeParse(data);
      expect(result.success).toBe(true);
    });

    it('menolak deskripsi kosong', () => {
      const data = {
        date: '2026-06-15',
        description: '   ',
      };
      const result = createLogSchema.safeParse(data);
      expect(result.success).toBe(false);
    });

    it('menolak tanggal lebih dari 1 hari di masa depan', () => {
      const future = new Date();
      future.setUTCDate(future.getUTCDate() + 5);
      const futureStr = future.toISOString().slice(0, 10);

      const result = createLogSchema.safeParse({
        date: futureStr,
        description: 'Kegiatan masa depan',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('updateLogSchema', () => {
    it('menerima update hanya deskripsi', () => {
      const result = updateLogSchema.safeParse({
        description: 'Deskripsi baru',
      });
      expect(result.success).toBe(true);
    });

    it('menolak object kosong', () => {
      const result = updateLogSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  describe('listLogsQuerySchema', () => {
    it('menerima nilai default', () => {
      const result = listLogsQuerySchema.parse({});
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });

    it('menolak from > to', () => {
      const result = listLogsQuerySchema.safeParse({
        from: '2026-06-20',
        to: '2026-06-10',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('getMaxAllowedDate', () => {
    it('mengembalikan string tanggal format YYYY-MM-DD', () => {
      const maxDate = getMaxAllowedDate();
      expect(maxDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe('logStatsQuerySchema', () => {
    it('menerima format YYYY-MM yang valid', () => {
      const result = logStatsQuerySchema.safeParse({ month: '2026-11' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.month).toBe('2026-11');
      }
    });

    it('menolak bulan tidak valid seperti 2026-13 atau 2026-00', () => {
      expect(logStatsQuerySchema.safeParse({ month: '2026-13' }).success).toBe(
        false,
      );
      expect(logStatsQuerySchema.safeParse({ month: '2026-00' }).success).toBe(
        false,
      );
    });

    it('menolak format tanggal lengkap YYYY-MM-DD atau string acak', () => {
      expect(
        logStatsQuerySchema.safeParse({ month: '2026-11-01' }).success,
      ).toBe(false);
      expect(logStatsQuerySchema.safeParse({ month: 'invalid' }).success).toBe(
        false,
      );
    });

    it('menolak jika month tidak ada', () => {
      expect(logStatsQuerySchema.safeParse({}).success).toBe(false);
    });
  });

  describe('exportLogsQuerySchema', () => {
    it('menerima month, format, dan memakai tz default Asia/Jakarta', () => {
      const result = exportLogsQuerySchema.safeParse({
        month: '2026-11',
        format: 'pdf',
      });
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.tz).toBe('Asia/Jakarta');
    });

    it('menerima format docx dan tz IANA lain', () => {
      for (const tz of ['UTC', 'Asia/Makassar', 'America/Argentina/Buenos_Aires']) {
        const result = exportLogsQuerySchema.safeParse({
          month: '2026-12',
          format: 'docx',
          tz,
        });
        expect(result.success).toBe(true);
      }
    });

    it('menolak month tidak valid atau hilang', () => {
      for (const month of ['2026-13', '2026-1', 'abc', undefined]) {
        expect(
          exportLogsQuerySchema.safeParse({ month, format: 'pdf' }).success,
        ).toBe(false);
      }
    });

    it('menolak format selain pdf/docx atau hilang', () => {
      for (const format of ['xlsx', 'PDF', '', undefined]) {
        expect(
          exportLogsQuerySchema.safeParse({ month: '2026-11', format }).success,
        ).toBe(false);
      }
    });

    it('menolak tz yang bukan nama IANA valid', () => {
      for (const tz of ['Mars/Base', '+07:00', '', 'Asia/Jakarta; DROP', 'x'.repeat(65)]) {
        expect(
          exportLogsQuerySchema.safeParse({ month: '2026-11', format: 'pdf', tz })
            .success,
        ).toBe(false);
      }
    });
  });});
