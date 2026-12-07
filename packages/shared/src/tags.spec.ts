import { describe, expect, it } from 'vitest';
import {
  matchAutoTags,
  normalizeTagSlug,
  type AutoTagCandidate,
} from './tags.js';

function tag(
  id: string,
  name: string,
  keywords: string[] = [],
): AutoTagCandidate {
  return { id, name, slug: normalizeTagSlug(name), keywords };
}

const FIX = tag('fix', 'Fix Bug', ['fix', 'bug', 'perbaiki', 'hotfix']);
const FEATURE = tag('feat', 'Feature', ['fitur', 'implementasi', 'endpoint']);
const MEETING = tag('meet', 'Meeting', ['rapat', 'standup', 'daily']);
const REVIEW = tag('rev', 'Review', ['code review', 'pull request', 'pr']);
const DOCS = tag('docs', 'Docs', ['dokumentasi', 'readme']);
const ALL = [FIX, FEATURE, MEETING, REVIEW, DOCS];

describe('normalizeTagSlug', () => {
  it('huruf kecil, tanpa diakritik, pemisah menjadi satu "-"', () => {
    expect(normalizeTagSlug('Fix Bug')).toBe('fix-bug');
    expect(normalizeTagSlug('  Fix   Bug!! ')).toBe('fix-bug');
    expect(normalizeTagSlug('Rapat Ké-2')).toBe('rapat-ke-2');
    expect(normalizeTagSlug('Café Résumé')).toBe('cafe-resume');
    expect(normalizeTagSlug('C++ / Node.js')).toBe('c-node-js');
  });

  it('kosong bila tidak ada huruf/angka', () => {
    expect(normalizeTagSlug('!!!')).toBe('');
    expect(normalizeTagSlug('   ')).toBe('');
  });

  it('idempoten dan deterministik', () => {
    const once = normalizeTagSlug('Fix Bug');
    expect(normalizeTagSlug(once)).toBe(once);
  });
});

describe('matchAutoTags', () => {
  it('mencocokkan kata kunci dengan batas kata', () => {
    expect(matchAutoTags('Menulis fix untuk login', ALL)).toEqual(['fix']);
  });

  it('batas kata: "fix" tidak cocok dengan "prefix" maupun "fixing"', () => {
    expect(matchAutoTags('Menambah prefix pada route', [FIX])).toEqual([]);
    expect(matchAutoTags('Sedang fixing masalah', [FIX])).toEqual([]);
    expect(matchAutoTags('Sedang fix, lalu selesai.', [FIX])).toEqual(['fix']);
  });

  it('tidak peka huruf besar/kecil dan diakritik', () => {
    expect(matchAutoTags('RAPAT harian tim', [MEETING])).toEqual(['meet']);
    expect(matchAutoTags('Perbaiki Bug di halaman', [FIX])).toEqual(['fix']);
    expect(matchAutoTags('Rápat koordinasi', [MEETING])).toEqual(['meet']);
  });

  it('nama tag dianggap kata kunci implisit', () => {
    const t = tag('t', 'Deploy', []);
    expect(matchAutoTags('Proses deploy ke staging', [t])).toEqual(['t']);
  });

  it('frasa: spasi cocok dengan spasi ganda atau "-"', () => {
    expect(matchAutoTags('Melakukan code review PR', [REVIEW])).toEqual(['rev']);
    expect(matchAutoTags('code   review selesai', [REVIEW])).toEqual(['rev']);
    expect(matchAutoTags('code-review selesai', [REVIEW])).toEqual(['rev']);
  });

  it('hashtag #slug, #Fix_Bug, dan #fixbug cocok', () => {
    const only = [tag('fix', 'Fix Bug', [])];
    expect(matchAutoTags('Selesai #fix-bug', only)).toEqual(['fix']);
    expect(matchAutoTags('Selesai #Fix_Bug', only)).toEqual(['fix']);
    expect(matchAutoTags('Selesai #fixbug', only)).toEqual(['fix']);
    expect(matchAutoTags('Selesai #fixes', only)).toEqual([]);
  });

  it('hashtag diprioritaskan di atas kata kunci biasa', () => {
    const result = matchAutoTags('Rapat dulu, lalu #docs', [MEETING, DOCS]);
    expect(result).toEqual(['docs', 'meet']);
  });

  it('urut menurut kemunculan pertama di teks bila bukan hashtag', () => {
    const result = matchAutoTags('Rapat pagi lalu fix bug login', [FIX, MEETING]);
    expect(result).toEqual(['meet', 'fix']);
  });

  it('deduplikasi: satu tag dengan banyak kata kunci hanya sekali', () => {
    const result = matchAutoTags('fix bug, hotfix, perbaiki fix', [FIX]);
    expect(result).toEqual(['fix']);
  });

  it('deduplikasi ID kembar pada daftar tag', () => {
    expect(matchAutoTags('fix', [FIX, { ...FIX }])).toEqual(['fix']);
  });

  it('dibatasi maxTags (default MAX_TAGS_PER_LOG = 5)', () => {
    const many = Array.from({ length: 8 }, (_, i) =>
      tag(`t${i}`, `Topik${i}`, [`kata${i}`]),
    );
    const text = many.map((_, i) => `kata${i}`).join(' ');
    expect(matchAutoTags(text, many)).toHaveLength(5);
    expect(matchAutoTags(text, many, 2)).toEqual(['t0', 't1']);
  });

  it('maxTags 0/negatif menghasilkan daftar kosong', () => {
    expect(matchAutoTags('fix bug', [FIX], 0)).toEqual([]);
    expect(matchAutoTags('fix bug', [FIX], -1)).toEqual([]);
  });

  it('karakter spesial regex di kata kunci aman', () => {
    const cpp = tag('cpp', 'Cpp', ['c++', 'node.js']);
    expect(matchAutoTags('Belajar c++ hari ini', [cpp])).toEqual(['cpp']);
    expect(matchAutoTags('Setup node.js server', [cpp])).toEqual(['cpp']);
    expect(matchAutoTags('Setup nodexjs server', [cpp])).toEqual([]);
  });

  it('kata kunci kosong/spasi dilewati tanpa error', () => {
    const odd = tag('odd', 'Odd', ['', '   ', '--']);
    expect(matchAutoTags('teks apa saja', [odd])).toEqual([]);
  });

  it('input kosong menghasilkan daftar kosong', () => {
    expect(matchAutoTags('', ALL)).toEqual([]);
    expect(matchAutoTags('fix bug', [])).toEqual([]);
  });

  it('deterministik: hasil sama pada pemanggilan berulang', () => {
    const text = 'Rapat pagi, code review PR, lalu fix bug dan update readme';
    const first = matchAutoTags(text, ALL);
    expect(matchAutoTags(text, ALL)).toEqual(first);
    expect(first).toEqual(['meet', 'rev', 'fix', 'docs']);
  });
});
