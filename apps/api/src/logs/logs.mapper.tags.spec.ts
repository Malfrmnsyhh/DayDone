import { describe, expect, it } from 'vitest';
import { toLogListItemResponse, toLogResponse } from './logs.mapper.js';

const base = {
  id: 'log-1',
  date: new Date('2026-11-03T00:00:00.000Z'),
  description: 'Fix bug login',
  createdAt: new Date('2026-11-03T10:00:00.000Z'),
  updatedAt: new Date('2026-11-03T10:00:00.000Z'),
  attachments: [],
};

const withTags = {
  ...base,
  tags: [
    { tag: { id: 't1', name: 'Fix Bug', slug: 'fix-bug', color: 'amber' } },
    { tag: { id: 't2', name: 'Meeting', slug: 'meeting', color: 'sky' } },
  ],
};

describe('Logs Mapper: tags', () => {
  it('toLogResponse memetakan tags menjadi TagSummary tanpa field pivot', () => {
    expect(toLogResponse(withTags).tags).toEqual([
      { id: 't1', name: 'Fix Bug', slug: 'fix-bug', color: 'amber' },
      { id: 't2', name: 'Meeting', slug: 'meeting', color: 'sky' },
    ]);
  });

  it('toLogListItemResponse menyertakan tags yang sama', () => {
    const res = toLogListItemResponse(withTags);
    expect(res.tags.map((t) => t.slug)).toEqual(['fix-bug', 'meeting']);
    expect(res.tags[0]).not.toHaveProperty('logEntryId');
  });

  it('tags kosong bila relasi tidak dimuat atau kosong', () => {
    expect(toLogResponse(base).tags).toEqual([]);
    expect(toLogListItemResponse({ ...base, tags: [] }).tags).toEqual([]);
  });
});