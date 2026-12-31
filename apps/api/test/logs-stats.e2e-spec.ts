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

describe('Logs Stats: Distribusi Tag Bulanan & Kompatibilitas Kontrak (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let tokenA: string;
  let tokenB: string;

  const api = () => request(app.getHttpServer());
  const authed = (token: string) => ({ Authorization: `Bearer ${token}` });

  const clean = async () => {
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
  });

  afterAll(async () => {
    if (prisma) await clean();
    if (app) await app.close();
  });

  it('mengembalikan field lama + tagDistribution multi-tag, untaggedLogCount, urutan deterministik, dan isolasi bulan serta pengguna', async () => {
    const tagFeature = (
      await api()
        .post('/api/v1/tags')
        .set(authed(tokenA))
        .send({ name: 'Feature', color: 'periwinkle' })
    ).body;
    const tagBug = (
      await api()
        .post('/api/v1/tags')
        .set(authed(tokenA))
        .send({ name: 'Bugfix', color: 'amber' })
    ).body;
    const tagReview = (
      await api()
        .post('/api/v1/tags')
        .set(authed(tokenA))
        .send({ name: 'Review', color: 'sky' })
    ).body;
    const tagUserB = (
      await api()
        .post('/api/v1/tags')
        .set(authed(tokenB))
        .send({ name: 'Rahasia B', color: 'lilac' })
    ).body;

    // User A Nov 2026:
    // - 2 Nov: Feature + Bugfix (multi-tag)
    // - 3 Nov: Feature + Review (multi-tag)
    // - 4 Nov: tanpa tag
    // User A Oct 2026 (bulan lain, tidak boleh masuk stats Nov):
    // - 15 Oct: Bugfix
    await api()
      .post('/api/v1/logs')
      .set(authed(tokenA))
      .send({
        date: '2026-11-02',
        description: 'Kerjakan fitur dan perbaikan',
        tagIds: [tagFeature.id, tagBug.id],
      });
    await api()
      .post('/api/v1/logs')
      .set(authed(tokenA))
      .send({
        date: '2026-11-03',
        description: 'Review PR fitur',
        tagIds: [tagFeature.id, tagReview.id],
      });
    await api()
      .post('/api/v1/logs')
      .set(authed(tokenA))
      .send({
        date: '2026-11-04',
        description: 'Catatan tanpa tag',
        tagIds: [],
      });
    await api()
      .post('/api/v1/logs')
      .set(authed(tokenA))
      .send({
        date: '2026-10-15',
        description: 'Bug bulan lalu',
        tagIds: [tagBug.id],
      });

    // User B Nov 2026 (tidak boleh bocor ke User A)
    await api()
      .post('/api/v1/logs')
      .set(authed(tokenB))
      .send({
        date: '2026-11-02',
        description: 'Log user B',
        tagIds: [tagUserB.id],
      });

    const res = await api()
      .get('/api/v1/logs/stats?month=2026-11')
      .set(authed(tokenA));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      month: '2026-11',
      totalThisMonth: 3,
      totalAllTime: 4,
      loggedDates: ['2026-11-02', '2026-11-03', '2026-11-04'],
      taggedLogCount: 2,
      untaggedLogCount: 1,
      tagDistribution: [
        {
          tagId: tagFeature.id,
          name: 'Feature',
          slug: 'feature',
          color: 'periwinkle',
          logCount: 2,
        },
        {
          tagId: tagBug.id,
          name: 'Bugfix',
          slug: 'bugfix',
          color: 'amber',
          logCount: 1,
        },
        {
          tagId: tagReview.id,
          name: 'Review',
          slug: 'review',
          color: 'sky',
          logCount: 1,
        },
      ],
    });
  });
});
