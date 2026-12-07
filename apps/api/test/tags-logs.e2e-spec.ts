import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setupTagsE2e, type TagsE2eContext } from './tags-e2e-setup.js';

interface TagSummaryBody {
  id: string;
  slug: string;
}

describe('Tags: auto-tag, PATCH, filter (e2e)', () => {
  let ctx: TagsE2eContext;
  let fixId: string;
  let meetingId: string;
  let docsId: string;
  let autoLogId: string;
  let manualLogId: string;

  const postLog = (body: Record<string, unknown>) =>
    ctx.api().post('/api/v1/logs').set(ctx.authed(ctx.tokenA)).send(body);
  const patchLog = (id: string, body: Record<string, unknown>) =>
    ctx
      .api()
      .patch(`/api/v1/logs/${id}`)
      .set(ctx.authed(ctx.tokenA))
      .send(body);
  const getAsA = (url: string) =>
    ctx.api().get(url).set(ctx.authed(ctx.tokenA));
  const slugs = (tags: TagSummaryBody[]) => tags.map((t) => t.slug).sort();

  beforeAll(async () => {
    ctx = await setupTagsE2e();
    const make = async (body: Record<string, unknown>) =>
      (await ctx.createTag(ctx.tokenA, body)).body.id as string;

    fixId = await make({
      name: 'Fix Bug',
      color: 'amber',
      keywords: ['fix', 'bug', 'perbaiki'],
    });
    meetingId = await make({
      name: 'Meeting',
      color: 'sky',
      keywords: ['rapat', 'standup'],
    });
    docsId = await make({
      name: 'Docs',
      color: 'emerald',
      keywords: ['dokumentasi', 'readme'],
    });
  });

  afterAll(async () => {
    if (ctx) await ctx.close();
  });

  it('POST /logs tanpa tagIds: auto-tag dari deskripsi', async () => {
    const res = await postLog({
      date: '2026-11-02',
      description: 'Rapat standup pagi lalu fix bug login',
    });

    expect(res.status).toBe(201);
    expect(slugs(res.body.tags)).toEqual(['fix-bug', 'meeting']);
    expect(res.body.tags[0]).toHaveProperty('color');
    autoLogId = res.body.id;
  });

  it('batas kata: "prefix" tidak memicu tag Fix Bug', async () => {
    const res = await postLog({
      date: '2026-11-03',
      description: 'Menambah prefix pada route baru',
    });
    expect(res.status).toBe(201);
    expect(res.body.tags).toEqual([]);
  });

  it('POST /logs dengan tagIds eksplisit dan []', async () => {
    const manual = await postLog({
      date: '2026-11-04',
      description: 'Apa saja tanpa kata kunci',
      tagIds: [docsId],
    });
    expect(manual.status).toBe(201);
    expect(slugs(manual.body.tags)).toEqual(['docs']);
    manualLogId = manual.body.id;

    const none = await postLog({
      date: '2026-11-05',
      description: 'Fix bug tapi tanpa tag',
      tagIds: [],
    });
    expect(none.status).toBe(201);
    expect(none.body.tags).toEqual([]);
  });

  it('GET /logs/:id dan daftar menyertakan tags', async () => {
    const one = await getAsA(`/api/v1/logs/${autoLogId}`);
    expect(slugs(one.body.tags)).toEqual(['fix-bug', 'meeting']);

    const list = await getAsA('/api/v1/logs');
    const item = list.body.data.find((l: { id: string }) => l.id === autoLogId);
    expect(slugs(item.tags)).toEqual(['fix-bug', 'meeting']);
  });

  it('GET /logs?tagId= menyaring dan kombinatif dengan search & tanggal', async () => {
    const byTag = await getAsA(`/api/v1/logs?tagId=${fixId}`);
    expect(byTag.status).toBe(200);
    expect(byTag.body.data.map((l: { id: string }) => l.id)).toEqual([
      autoLogId,
    ]);
    expect(byTag.body.meta.total).toBe(1);

    const combined = await getAsA(
      `/api/v1/logs?tagId=${fixId}&search=standup&from=2026-11-01&to=2026-11-30`,
    );
    expect(combined.body.data).toHaveLength(1);

    const miss = await getAsA(
      `/api/v1/logs?tagId=${fixId}&search=tidak-ada-kata-ini`,
    );
    expect(miss.body.data).toEqual([]);

    expect((await getAsA('/api/v1/logs?tagId=bukan-uuid')).status).toBe(400);
  });

  it('GET /tags memuat logCount yang benar', async () => {
    const res = await getAsA('/api/v1/tags');
    const count = (id: string) =>
      res.body.find((t: { id: string }) => t.id === id).logCount;
    expect(count(fixId)).toBe(1);
    expect(count(meetingId)).toBe(1);
    expect(count(docsId)).toBe(1);
  });

  it('PATCH /logs/:id: ganti, pertahankan, autoTag, kosongkan, dan tolak ambigu', async () => {
    const replaced = await patchLog(autoLogId, { tagIds: [docsId] });
    expect(replaced.status).toBe(200);
    expect(slugs(replaced.body.tags)).toEqual(['docs']);

    // deskripsi berubah tanpa tagIds/autoTag: tag lama dipertahankan
    const kept = await patchLog(autoLogId, {
      description: 'Rapat standup yang diubah',
    });
    expect(slugs(kept.body.tags)).toEqual(['docs']);

    const auto = await patchLog(autoLogId, { autoTag: true });
    expect(slugs(auto.body.tags)).toEqual(['meeting']);

    const cleared = await patchLog(autoLogId, { tagIds: [] });
    expect(cleared.body.tags).toEqual([]);

    const ambiguous = await patchLog(autoLogId, {
      tagIds: [docsId],
      autoTag: true,
    });
    expect(ambiguous.status).toBe(400);
  });

  it('menghapus tag tidak menghapus logbook; relasi ikut hilang', async () => {
    const del = await ctx
      .api()
      .delete(`/api/v1/tags/${docsId}`)
      .set(ctx.authed(ctx.tokenA));
    expect(del.status).toBe(204);

    const log = await getAsA(`/api/v1/logs/${manualLogId}`);
    expect(log.status).toBe(200);
    expect(log.body.tags).toEqual([]);
    expect(log.body.description).toBe('Apa saja tanpa kata kunci');
  });
});
