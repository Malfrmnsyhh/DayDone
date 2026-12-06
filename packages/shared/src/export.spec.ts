import { describe, expect, it } from 'vitest';
import { buildExportFileName } from './export.js';

describe('buildExportFileName', () => {
  it('memakai pola daydone-logbook-YYYY-MM.<format>', () => {
    expect(buildExportFileName('2026-11', 'pdf')).toBe(
      'daydone-logbook-2026-11.pdf',
    );
    expect(buildExportFileName('2026-12', 'docx')).toBe(
      'daydone-logbook-2026-12.docx',
    );
  });
});
