import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { FakeGoogleOAuthService } from '../src/auth/google/fake-google-oauth.service.js';
import { GOOGLE_OAUTH_SERVICE } from '../src/auth/google/google-oauth.interface.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { InMemoryStorageProvider } from '../src/storage/in-memory-storage.provider.js';
import { STORAGE_PROVIDER } from '../src/storage/storage.interface.js';
import { assertLocalDatabaseOnly } from './db-safety-guard.js';

describe('Schedule: CRUD, Overlap, Status & Tag Relations (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let tokenA: string;
  let tokenB: string;
  let tagBackendId: string;
  let tagRapatId: string;
  let tagUserBId: string;
  let mainEventId: string;

  const api = () => request(app.getHttpServer());
  const authed = (token: string) => ({ Authorization: `Bearer ${token}` });

  const clean = async () => {
    await prisma.scheduleEventTag.deleteMany();
    await prisma.scheduleEvent.deleteMany();
    await prisma.calendarDayStatus.deleteMany();
    await prisma.internshipPeriod.deleteMany();
    await prisma.logEntryTag.deleteMany();
    await prisma.tag.deleteMany();
    await prisma.attachment.deleteMany();
    await prisma.logEntry.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
  };

  beforeAll(async () => {
    assertLocalDatabaseOnly(process.env.DATABASE_URL!, process.env.DIRECT_URL);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(GOOGLE_OAUTH_SERVICE)
      .useValue(new FakeGoogleOAuthService())
      .overrideProvider(STORAGE_PROVIDER)
      .useValue(new InMemoryStorageProvider())
      .compile();

    app = moduleFixture.createNestApplication<INestApplication<App>>();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();

    prisma = app.get<PrismaService>(PrismaService);
    await clean();

    const loginA = await api()
      .post('/api/v1/auth/google')
      .send({ code: 'code-dev-a', platform: 'MOBILE' });
    const loginB = await api()
      .post('/api/v1/auth/google')
      .send({ code: 'code-dev-b', platform: 'MOBILE' });

    tokenA = loginA.body.accessToken;
    tokenB = loginB.body.accessToken;

    const rapat = await api()
      .post('/api/v1/tags')
      .set(authed(tokenA))
      .send({ name: 'Rapat', color: 'sky' });
    const backend = await api()
      .post('/api/v1/tags')
      .set(authed(tokenA))
      .send({ name: 'Backend', color: 'amber' });
    const foreign = await api()
      .post('/api/v1/tags')
      .set(authed(tokenB))
      .send({ name: 'Milik B', color: 'lilac' });

    tagRapatId = rapat.body.id;
    tagBackendId = backend.body.id;
    tagUserBId = foreign.body.id;
  });

  afterAll(async () => {
    if (prisma) await clean();
    if (app) await app.close();
  });

  it('401 tanpa token pada endpoint jadwal', async () => {
    expect(
      (
        await api().get(
          '/api/v1/schedule/events?from=2026-11-01T00:00:00Z&to=2026-11-30T00:00:00Z',
        )
      ).status,
    ).toBe(401);

    expect(
      (
        await api().post('/api/v1/schedule/events').send({
          title: 'Tanpa Login',
          startAt: '2026-11-10T09:00:00+07:00',
          endAt: '2026-11-10T10:00:00+07:00',
        })
      ).status,
    ).toBe(401);
  });

  it('validasi 400: endAt <= startAt, timezone invalid, tag duplikat, rentang > 62 hari, dan non-UUID', async () => {
    expect(
      (
        await api()
          .post('/api/v1/schedule/events')
          .set(authed(tokenA))
          .send({
            title: 'Waktu terbalik',
            startAt: '2026-11-10T10:00:00+07:00',
            endAt: '2026-11-10T09:00:00+07:00',
          })
      ).status,
    ).toBe(400);

    expect(
      (
        await api()
          .post('/api/v1/schedule/events')
          .set(authed(tokenA))
          .send({
            title: 'Timezone salah',
            startAt: '2026-11-10T09:00:00+07:00',
            endAt: '2026-11-10T10:00:00+07:00',
            timezone: '+07:00',
          })
      ).status,
    ).toBe(400);

    expect(
      (
        await api()
          .post('/api/v1/schedule/events')
          .set(authed(tokenA))
          .send({
            title: 'Tag duplikat',
            startAt: '2026-11-10T09:00:00+07:00',
            endAt: '2026-11-10T10:00:00+07:00',
            tagIds: [tagRapatId, tagRapatId],
          })
      ).status,
    ).toBe(400);

    expect(
      (
        await api()
          .get(
            '/api/v1/schedule/events?from=2026-11-01T00:00:00Z&to=2027-01-15T00:00:00Z',
          )
          .set(authed(tokenA))
      ).status,
    ).toBe(400);

    expect(
      (
        await api()
          .get('/api/v1/schedule/events/bukan-uuid')
          .set(authed(tokenA))
      ).status,
    ).toBe(400);
  });

  it('POST /schedule/events: buat jadwal tanpa tag, dengan tag urut nama, dan izinkan jadwal tumpang tindih', async () => {
    const plain = await api()
      .post('/api/v1/schedule/events')
      .set(authed(tokenA))
      .send({
        title: '  Review Modul API  ',
        startAt: '2026-11-10T09:00:00+07:00',
        endAt: '2026-11-10T10:00:00+07:00',
      });

    expect(plain.status).toBe(201);
    expect(plain.body).toMatchObject({
      title: 'Review Modul API',
      description: null,
      location: null,
      timezone: 'Asia/Jakarta',
      allDay: false,
      status: 'SCHEDULED',
      reminderMinutes: null,
      tags: [],
    });
    expect(plain.body.userId).toBeUndefined();

    // Jadwal tumpang tindih di jam yang sama tetap diterima (tidak ditolak)
    const tagged = await api()
      .post('/api/v1/schedule/events')
      .set(authed(tokenA))
      .send({
        title: 'Daily Standup',
        description: 'Sinkronisasi sprint',
        location: 'Google Meet',
        startAt: '2026-11-10T09:30:00+07:00',
        endAt: '2026-11-10T10:30:00+07:00',
        reminderMinutes: 15,
        tagIds: [tagRapatId, tagBackendId],
      });

    expect(tagged.status).toBe(201);
    expect(tagged.body.tags.map((t: { name: string }) => t.name)).toEqual([
      'Backend',
      'Rapat',
    ]);
    mainEventId = tagged.body.id;
  });

  it('POST /schedule/events: tag milik pengguna lain ditolak 404 SCHEDULE_TAG_NOT_FOUND tanpa data parsial', async () => {
    const res = await api()
      .post('/api/v1/schedule/events')
      .set(authed(tokenA))
      .send({
        title: 'Tidak Boleh Tersimpan',
        startAt: '2026-11-11T09:00:00+07:00',
        endAt: '2026-11-11T10:00:00+07:00',
        tagIds: [tagBackendId, tagUserBId],
      });

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('SCHEDULE_TAG_NOT_FOUND');

    const leakedCount = await prisma.scheduleEvent.count({
      where: { title: 'Tidak Boleh Tersimpan' },
    });
    expect(leakedCount).toBe(0);
  });

  it('GET /schedule/events: semantik overlap rentang, filter status, dan filter tagId', async () => {
    // Jadwal lintas batas awal (mulai sebelum from, selesai setelah from) -> HARUS muncul
    const crossing = await api()
      .post('/api/v1/schedule/events')
      .set(authed(tokenA))
      .send({
        title: 'Workshop Lintas Bulan',
        startAt: '2026-10-31T22:00:00+07:00',
        endAt: '2026-11-01T02:00:00+07:00',
      });
    expect(crossing.status).toBe(201);

    // Jadwal selesai persis di batas `from` (endAt === from) -> TIDAK boleh muncul
    const touching = await api()
      .post('/api/v1/schedule/events')
      .set(authed(tokenA))
      .send({
        title: 'Selesai Tepat di Batas',
        startAt: '2026-10-31T20:00:00+07:00',
        endAt: '2026-11-01T00:00:00+07:00',
      });
    expect(touching.status).toBe(201);

    const list = await api()
      .get(
        `/api/v1/schedule/events?from=${encodeURIComponent('2026-11-01T00:00:00+07:00')}&to=${encodeURIComponent('2026-11-30T23:59:59+07:00')}`,
      )
      .set(authed(tokenA));

    expect(list.status).toBe(200);
    expect(list.body.map((e: { title: string }) => e.title)).toEqual([
      'Workshop Lintas Bulan',
      'Review Modul API',
      'Daily Standup',
    ]);

    // Filter tagId
    const byTag = await api()
      .get(
        `/api/v1/schedule/events?from=${encodeURIComponent('2026-11-01T00:00:00+07:00')}&to=${encodeURIComponent('2026-11-30T23:59:59+07:00')}&tagId=${tagBackendId}`,
      )
      .set(authed(tokenA));

    expect(byTag.status).toBe(200);
    expect(byTag.body).toHaveLength(1);
    expect(byTag.body[0].id).toBe(mainEventId);

    // Filter status DONE (belum ada yang DONE)
    const byDone = await api()
      .get(
        `/api/v1/schedule/events?from=${encodeURIComponent('2026-11-01T00:00:00+07:00')}&to=${encodeURIComponent('2026-11-30T23:59:59+07:00')}&status=DONE`,
      )
      .set(authed(tokenA));

    expect(byDone.status).toBe(200);
    expect(byDone.body).toEqual([]);
  });

  it('isolasi lintas pengguna: user B mendapat 404 SCHEDULE_EVENT_NOT_FOUND untuk get/patch/status/delete jadwal user A', async () => {
    const getRes = await api()
      .get(`/api/v1/schedule/events/${mainEventId}`)
      .set(authed(tokenB));
    expect(getRes.status).toBe(404);
    expect(getRes.body.code).toBe('SCHEDULE_EVENT_NOT_FOUND');

    const patchRes = await api()
      .patch(`/api/v1/schedule/events/${mainEventId}`)
      .set(authed(tokenB))
      .send({ title: 'Bajak' });
    expect(patchRes.status).toBe(404);
    expect(patchRes.body.code).toBe('SCHEDULE_EVENT_NOT_FOUND');

    const statusRes = await api()
      .patch(`/api/v1/schedule/events/${mainEventId}/status`)
      .set(authed(tokenB))
      .send({ status: 'CANCELLED' });
    expect(statusRes.status).toBe(404);
    expect(statusRes.body.code).toBe('SCHEDULE_EVENT_NOT_FOUND');

    const delRes = await api()
      .delete(`/api/v1/schedule/events/${mainEventId}`)
      .set(authed(tokenB));
    expect(delRes.status).toBe(404);
    expect(delRes.body.code).toBe('SCHEDULE_EVENT_NOT_FOUND');
  });

  it('PATCH /schedule/events/:id & /:id/status: validasi waktu final, ganti tag, ubah status', async () => {
    // Update parsial endAt <= startAt tersimpan -> 400
    const badEnd = await api()
      .patch(`/api/v1/schedule/events/${mainEventId}`)
      .set(authed(tokenA))
      .send({ endAt: '2026-11-10T09:00:00+07:00' });
    expect(badEnd.status).toBe(400);

    // Ganti relasi tag & kosongkan location
    const updated = await api()
      .patch(`/api/v1/schedule/events/${mainEventId}`)
      .set(authed(tokenA))
      .send({
        location: '   ',
        tagIds: [tagRapatId],
      });
    expect(updated.status).toBe(200);
    expect(updated.body.location).toBeNull();
    expect(updated.body.tags.map((t: { id: string }) => t.id)).toEqual([
      tagRapatId,
    ]);

    // Ubah status menjadi DONE
    const done = await api()
      .patch(`/api/v1/schedule/events/${mainEventId}/status`)
      .set(authed(tokenA))
      .send({ status: 'DONE' });
    expect(done.status).toBe(200);
    expect(done.body.status).toBe('DONE');
  });

  it('DELETE /schedule/events/:id menghapus jadwal dan relasi pivot secara cascade', async () => {
    const del = await api()
      .delete(`/api/v1/schedule/events/${mainEventId}`)
      .set(authed(tokenA));
    expect(del.status).toBe(204);

    const pivotCount = await prisma.scheduleEventTag.count({
      where: { scheduleEventId: mainEventId },
    });
    expect(pivotCount).toBe(0);

    const afterDel = await api()
      .get(`/api/v1/schedule/events/${mainEventId}`)
      .set(authed(tokenA));
    expect(afterDel.status).toBe(404);
    expect(afterDel.body.code).toBe('SCHEDULE_EVENT_NOT_FOUND');
  });
});