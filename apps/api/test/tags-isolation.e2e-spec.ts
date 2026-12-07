import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setupTagsE2e, type TagsE2eContext } from './tags-e2e-setup.js';

describe('Tags: isolasi antar-user / anti-IDOR (e2e)', () => {
  let ctx: TagsE2eContext;
  let tagA: string;
  let tagB: string;
  let logA: string;

  const asB = (token = ctx?.tokenB) => ctx.authed(token);

  beforeAll(async () => {
    ctx = await setupTagsE2e();

    tagA = (
      await ctx.createTag(ctx.tokenA, {
        name: 'Fix Bug',
        keywords: ['fix', 'bug'],
      })
    ).body.id;
    tagB = (await ctx.createTag(ctx.tokenB, { name: 'Rahasia B' })).body.id;

    const log = await ctx
      .api()
      .post('/api/v1/logs')
      .set(ctx.authed(ctx.tokenA))
      .send({ date: '2026-11-02', description: 'Fix bug milik A' });
    logA = log.body.id;
  });

  afterAll(async () => {
    if (ctx) await ctx.close();
  });

  it('B tidak bisa PATCH tag milik A → 404 TAG_NOT_FOUND', async () => {
    const res = await ctx
      .api()
      .patch(`/api/v1/tags/${tagA}`)
      .set(asB())
      .send({ name: 'Diretas' });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('TAG_NOT_FOUND');
  });

  it('B tidak bisa DELETE tag milik A → 404, tag A tetap ada', async () => {
    const res = await ctx.api().delete(`/api/v1/tags/${tagA}`).set(asB());
    expect(res.status).toBe(404);

    const stillThere = await ctx
      .api()
      .get('/api/v1/tags')
      .set(ctx.authed(ctx.tokenA));
    expect(stillThere.body.some((t: { id: string }) => t.id === tagA)).toBe(
      true,
    );
  });

  it('GET /tags B hanya memuat tag B', async () => {
    const res = await ctx.api().get('/api/v1/tags').set(asB());
    expect(res.body.map((t: { id: string }) => t.id)).toEqual([tagB]);
  });

  it('B memakai tag A pada POST /logs → 404 TAG_NOT_FOUND, logbook tidak terbentuk', async () => {
    const res = await ctx
      .api()
      .post('/api/v1/logs')
      .set(asB())
      .send({ date: '2026-11-02', description: 'Logbook B', tagIds: [tagA] });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('TAG_NOT_FOUND');

    const list = await ctx.api().get('/api/v1/logs').set(asB());
    expect(list.body.data).toEqual([]);
  });

  it('B memakai tag A pada PATCH logbook miliknya → 404 TAG_NOT_FOUND', async () => {
    const own = await ctx
      .api()
      .post('/api/v1/logs')
      .set(asB())
      .send({ date: '2026-11-03', description: 'Logbook B sah' });
    expect(own.status).toBe(201);

    const res = await ctx
      .api()
      .patch(`/api/v1/logs/${own.body.id}`)
      .set(asB())
      .send({ tagIds: [tagA] });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('TAG_NOT_FOUND');
  });

  it('B tidak bisa menandai logbook milik A → 404', async () => {
    const res = await ctx
      .api()
      .patch(`/api/v1/logs/${logA}`)
      .set(asB())
      .send({ tagIds: [tagB] });
    expect(res.status).toBe(404);
  });

  it('filter tagId milik A oleh B → 200 daftar kosong', async () => {
    const res = await ctx
      .api()
      .get(`/api/v1/logs?tagId=${tagA}`)
      .set(asB());
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.meta.total).toBe(0);
  });

  it('auto-tag B tidak pernah memakai tag A walau deskripsinya cocok', async () => {
    const res = await ctx
      .api()
      .post('/api/v1/logs')
      .set(asB())
      .send({ date: '2026-11-04', description: 'Fix bug lagi' });
    expect(res.status).toBe(201);
    expect(res.body.tags).toEqual([]);
  });
});
