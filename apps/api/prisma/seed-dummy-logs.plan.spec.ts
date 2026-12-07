import { MAX_TAGS_PER_USER } from '@daydone/shared';
import { describe, expect, it } from 'vitest';
import { getWeekdaysInMonth } from './dummy-logs.js';
import { planSeed, tagIdsForEntry } from './seed-dummy-logs.plan.js';

const today = '2026-12-07';

function userTag(i: number, name: string, keywords: string[] = []) {
  return {
    id: `u${i}`,
    name,
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    keywords,
  };
}

describe('planSeed', () => {
  it('user baru tanpa tag: membuat kelima tag starter dan entri hari kerja kosong', () => {
    const plan = planSeed({
      months: ['2026-11'],
      existingDates: new Set(),
      userTags: [],
      today,
    });

    expect(plan.startersToCreate.map((t) => t.name)).toEqual([
      'Fix Bug',
      'Feature',
      'Meeting',
      'Review',
      'Docs',
    ]);
    expect(plan.entries).toHaveLength(21);
    expect(plan.candidates.every((c) => c.id.startsWith('new:'))).toBe(true);
  });

  it('tag starter yang sudah ada tidak dibuat ulang (idempoten)', () => {
    const plan = planSeed({
      months: ['2026-11'],
      existingDates: new Set(),
      userTags: [userTag(1, 'Fix Bug', ['fix']), userTag(2, 'Docs', ['docs'])],
      today,
    });

    expect(plan.startersToCreate.map((t) => t.name)).toEqual([
      'Feature',
      'Meeting',
      'Review',
    ]);
    expect(plan.candidates).toHaveLength(5);
  });

  it('menghormati batas 30 tag per user', () => {
    const many = Array.from({ length: MAX_TAGS_PER_USER - 2 }, (_, i) =>
      userTag(i, `Topik ${i}`),
    );
    const plan = planSeed({
      months: ['2026-11'],
      existingDates: new Set(),
      userTags: many,
      today,
    });
    expect(plan.startersToCreate).toHaveLength(2);

    const full = planSeed({
      months: ['2026-11'],
      existingDates: new Set(),
      userTags: [...many, userTag(98, 'A'), userTag(99, 'B')],
      today,
    });
    expect(full.startersToCreate).toEqual([]);
  });

  it('run kedua: seluruh hari kerja terisi → nol entri baru dan nol tag baru', () => {
    const all = new Set(getWeekdaysInMonth('2026-11'));
    const first = planSeed({
      months: ['2026-11'],
      existingDates: new Set(),
      userTags: [],
      today,
    });
    const second = planSeed({
      months: ['2026-11'],
      existingDates: all,
      userTags: first.candidates.map((c, i) => ({ ...c, id: `real-${i}` })),
      today,
    });

    expect(second.entries).toEqual([]);
    expect(second.startersToCreate).toEqual([]);
    expect(second.skippedExisting).toBe(21);
  });

  it('tagIdsForEntry memakai matchAutoTags terhadap kandidat', () => {
    const plan = planSeed({
      months: ['2026-11'],
      existingDates: new Set(),
      userTags: [],
      today,
    });
    const entry = {
      date: '2026-11-02',
      description: 'Rapat standup pagi lalu fix bug login',
      createdAt: new Date(),
    };
    const names = tagIdsForEntry(entry, plan.candidates).map(
      (id) => plan.candidates.find((c) => c.id === id)?.name,
    );
    expect(names).toEqual(expect.arrayContaining(['Meeting', 'Fix Bug']));
  });
});
