import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setupTagsE2e, type TagsE2eContext } from './tags-e2e-setup.js';

describe('Tags: CRUD (e2e)', () => {
  let ctx: TagsE2eContext;
  let tagId: string;

  beforeAll(async () => {
    ctx = await setupTagsE2e();
  });

  afterAll(async () => {
    if (ctx) await ctx.close();
  });

  it('401 tanpa token', async () => {
    expect((await ctx.api().get('/api/v1/tags')).status).toBe(401);
    expect(
      (await ctx.api().post('/api/v1/tags').send({ name: 'X' })).status,
    ).toBe(401);
  });

  it('POST /tags membuat tag, menormalkan slug & keywords (201)', async () => {
    const res = await ctx.createTag(ctx.tokenA, {
      name: '  Fix Bug ',
      color: 'amber',
      keywords: ['Fix', 'BUG', 'perbaiki', 'fix'],
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      name: 'Fix Bug',
      slug: 'fix-bug',
      color: 'amber',
      keywords: ['fix', 'bug', 'perbaiki'],
      logCount: 0,
    });
    expect(res.body.userId).toBeUndefined();
    tagId = res.body.id;
  });

  it('POST /tags: slug sama → 409 TAG_NAME_CONFLICT', async () => {
    const res = await ctx.createTag(ctx.tokenA, { name: 'fix   bug' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('TAG_NAME_CONFLICT');
  });

  it('POST /tags: validasi → 400 (kosong, warna asing, tanpa huruf)', async () => {
    expect((await ctx.createTag(ctx.tokenA, { name: '   ' })).status).toBe(400);
    expect(
      (await ctx.createTag(ctx.tokenA, { name: 'Ok', color: 'merah' })).status,
    ).toBe(400);
    expect((await ctx.createTag(ctx.tokenA, { name: '!!!' })).status).toBe(400);
  });

  it('nama sama milik user lain tidak bentrok (unik per user)', async () => {
    const res = await ctx.createTag(ctx.tokenB, { name: 'Fix Bug' });
    expect(res.status).toBe(201);
  });

  it('GET /tags: hanya milik sendiri, urut nama, ada logCount', async () => {
    await ctx.createTag(ctx.tokenA, { name: 'Docs', color: 'emerald' });
    const res = await ctx.api().get('/api/v1/tags').set(ctx.authed(ctx.tokenA));

    expect(res.status).toBe(200);
    expect(res.body.map((t: { name: string }) => t.name)).toEqual([
      'Docs',
      'Fix Bug',
    ]);
    expect(
      res.body.every((t: { logCount: number }) => t.logCount === 0),
    ).toBe(true);
  });

  it('PATCH /tags/:id: ubah nama (slug dihitung ulang), warna, keywords', async () => {
    const res = await ctx
      .api()
      .patch(`/api/v1/tags/${tagId}`)
      .set(ctx.authed(ctx.tokenA))
      .send({ name: 'Bugfix', color: 'lilac', keywords: ['hotfix'] });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: tagId,
      name: 'Bugfix',
      slug: 'bugfix',
      color: 'lilac',
      keywords: ['hotfix'],
    });
  });

  it('PATCH /tags/:id: bentrok → 409; body kosong → 400', async () => {
    const conflict = await ctx
      .api()
      .patch(`/api/v1/tags/${tagId}`)
      .set(ctx.authed(ctx.tokenA))
      .send({ name: 'docs' });
    expect(conflict.status).toBe(409);
    expect(conflict.body.code).toBe('TAG_NAME_CONFLICT');

    const empty = await ctx
      .api()
      .patch(`/api/v1/tags/${tagId}`)
      .set(ctx.authed(ctx.tokenA))
      .send({});
    expect(empty.status).toBe(400);
  });

  it('id non-UUID → 400', async () => {
    const patch = await ctx
      .api()
      .patch('/api/v1/tags/bukan-uuid')
      .set(ctx.authed(ctx.tokenA))
      .send({ color: 'sky' });
    expect(patch.status).toBe(400);
    const del = await ctx
      .api()
      .delete('/api/v1/tags/bukan-uuid')
      .set(ctx.authed(ctx.tokenA));
    expect(del.status).toBe(400);
  });

  it('DELETE /tags/:id → 204, ulangi → 404 TAG_NOT_FOUND', async () => {
    const tmp = await ctx.createTag(ctx.tokenA, { name: 'Sementara' });
    const del = await ctx
      .api()
      .delete(`/api/v1/tags/${tmp.body.id}`)
      .set(ctx.authed(ctx.tokenA));
    expect(del.status).toBe(204);

    const again = await ctx
      .api()
      .delete(`/api/v1/tags/${tmp.body.id}`)
      .set(ctx.authed(ctx.tokenA));
    expect(again.status).toBe(404);
    expect(again.body.code).toBe('TAG_NOT_FOUND');
  });

  it('batas 30 tag per user → 409 TAG_LIMIT_REACHED', async () => {
    const before = await ctx.api().get('/api/v1/tags').set(ctx.authed(ctx.tokenA));
    const existing = before.body.length as number;
    for (let i = existing; i < 30; i++) {
      const res = await ctx.createTag(ctx.tokenA, { name: `Topik ${i}` });
      expect(res.status).toBe(201);
    }

    const over = await ctx.createTag(ctx.tokenA, { name: 'Kelebihan' });
    expect(over.status).toBe(409);
    expect(over.body.code).toBe('TAG_LIMIT_REACHED');

    // user lain tidak terpengaruh batas milik A
    const other = await ctx.createTag(ctx.tokenB, { name: 'Tetap Bisa' });
    expect(other.status).toBe(201);
  });
});
