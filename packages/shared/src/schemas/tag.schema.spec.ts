import { describe, expect, it } from 'vitest';
import { ErrorCode, ERROR_MESSAGES } from '../errors.js';
import {
  MAX_KEYWORDS_PER_TAG,
  MAX_TAGS_PER_LOG,
  MAX_TAG_NAME_LENGTH,
  TAG_COLORS,
} from '../constants.js';
import {
  createLogSchema,
  listLogsQuerySchema,
  updateLogSchema,
} from './log.schema.js';
import { createTagSchema, updateTagSchema } from './tag.schema.js';

const UUID_A = '11111111-1111-4111-8111-111111111111';
const UUID_B = '22222222-2222-4222-8222-222222222222';

describe('createTagSchema', () => {
  it('menerima nama saja dengan default warna periwinkle & keywords []', () => {
    const result = createTagSchema.parse({ name: '  Fix Bug  ' });
    expect(result).toEqual({
      name: 'Fix Bug',
      color: 'periwinkle',
      keywords: [],
    });
  });

  it('menormalkan keywords: huruf kecil, spasi dirapatkan, tanpa duplikat', () => {
    const result = createTagSchema.parse({
      name: 'Review',
      keywords: ['Code  Review', 'code review', ' PR ', 'pr'],
    });
    expect(result.keywords).toEqual(['code review', 'pr']);
  });

  it('menolak nama kosong, terlalu panjang, atau tanpa huruf/angka', () => {
    expect(createTagSchema.safeParse({ name: '   ' }).success).toBe(false);
    expect(createTagSchema.safeParse({}).success).toBe(false);
    expect(
      createTagSchema.safeParse({ name: 'a'.repeat(MAX_TAG_NAME_LENGTH + 1) })
        .success,
    ).toBe(false);
    expect(createTagSchema.safeParse({ name: '!!!' }).success).toBe(false);
    expect(
      createTagSchema.safeParse({ name: 'a'.repeat(MAX_TAG_NAME_LENGTH) })
        .success,
    ).toBe(true);
  });

  it('hanya menerima warna dari TAG_COLORS', () => {
    for (const color of TAG_COLORS) {
      expect(createTagSchema.safeParse({ name: 'X', color }).success).toBe(true);
    }
    expect(createTagSchema.safeParse({ name: 'X', color: 'red' }).success).toBe(
      false,
    );
  });

  it('membatasi jumlah dan isi keywords', () => {
    const tooMany = Array.from({ length: MAX_KEYWORDS_PER_TAG + 1 }, (_, i) => `k${i}`);
    expect(createTagSchema.safeParse({ name: 'X', keywords: tooMany }).success).toBe(false);
    expect(createTagSchema.safeParse({ name: 'X', keywords: [''] }).success).toBe(false);
    expect(
      createTagSchema.safeParse({ name: 'X', keywords: ['a'.repeat(41)] }).success,
    ).toBe(false);
  });
});

describe('updateTagSchema', () => {
  it('menerima subset field dan menolak objek kosong', () => {
    expect(updateTagSchema.safeParse({ color: 'amber' }).success).toBe(true);
    expect(updateTagSchema.safeParse({ keywords: [] }).success).toBe(true);
    expect(updateTagSchema.safeParse({}).success).toBe(false);
    expect(updateTagSchema.safeParse({ name: '' }).success).toBe(false);
  });
});

describe('perluasan skema log untuk tag', () => {
  it('createLogSchema: tagIds opsional, deduplikasi, maksimal 5, harus UUID', () => {
    const base = { date: '2026-11-02', description: 'Fix bug login' };
    expect(createLogSchema.safeParse(base).success).toBe(true);

    const dedup = createLogSchema.parse({ ...base, tagIds: [UUID_A, UUID_A, UUID_B] });
    expect(dedup.tagIds).toEqual([UUID_A, UUID_B]);

    expect(createLogSchema.parse({ ...base, tagIds: [] }).tagIds).toEqual([]);
    expect(createLogSchema.safeParse({ ...base, tagIds: ['bukan-uuid'] }).success).toBe(false);

    const six = Array.from({ length: MAX_TAGS_PER_LOG + 1 }, (_, i) =>
      `00000000-0000-4000-8000-00000000000${i}`,
    );
    expect(createLogSchema.safeParse({ ...base, tagIds: six }).success).toBe(false);
  });

  it('updateLogSchema: tagIds/autoTag berdiri sendiri valid, kombinasi ambigu ditolak', () => {
    expect(updateLogSchema.safeParse({ tagIds: [UUID_A] }).success).toBe(true);
    expect(updateLogSchema.safeParse({ tagIds: [] }).success).toBe(true);
    expect(updateLogSchema.safeParse({ autoTag: true }).success).toBe(true);
    expect(updateLogSchema.safeParse({ autoTag: false }).success).toBe(true);
    expect(updateLogSchema.safeParse({ tagIds: [], autoTag: true }).success).toBe(true);
    expect(updateLogSchema.safeParse({ tagIds: [UUID_A], autoTag: true }).success).toBe(false);
    expect(updateLogSchema.safeParse({}).success).toBe(false);
  });

  it('listLogsQuerySchema: tagId opsional dan harus UUID', () => {
    expect(listLogsQuerySchema.safeParse({}).success).toBe(true);
    expect(listLogsQuerySchema.parse({ tagId: UUID_A }).tagId).toBe(UUID_A);
    expect(listLogsQuerySchema.safeParse({ tagId: 'abc' }).success).toBe(false);
  });
});

describe('kode error tag', () => {
  it('memiliki kode dan pesan Bahasa Indonesia', () => {
    for (const code of [
      ErrorCode.TAG_NAME_CONFLICT,
      ErrorCode.TAG_LIMIT_REACHED,
      ErrorCode.TAG_NOT_FOUND,
    ]) {
      expect(ERROR_MESSAGES[code].length).toBeGreaterThan(5);
    }
  });
});
