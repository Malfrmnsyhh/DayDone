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

describe('Calendar: Periode Magang, Status Hari & Overview (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let tokenA: string;
  let tokenB: string;
  let periodA1Id: string;
  let periodA2Id: string;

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

  it('401 tanpa token pada endpoint kalender', async () => {
    expect((await api().get('/api/v1/calendar/periods')).status).toBe(401);
    expect(
      (await api().get('/api/v1/calendar/overview?month=2026-11')).status,
    ).toBe(401);
  });

  it('GET /calendar/overview aman tanpa periode aktif dan mengirim sinyal fallback', async () => {
    const res = await api()
      .get('/api/v1/calendar/overview?month=2026-11&today=2026-11-10')
      .set(authed(tokenA));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      hasActivePeriod: false,
      fallbackMode: 'WEEKDAYS_MON_FRI',
      month: '2026-11',
      today: '2026-11-10',
      activePeriod: null,
      todayStatus: null,
      dayStatuses: [],
      monthSummary: null,
      streakDays: null,
      periodProgress: null,
    });
  });

  it('POST /calendar/periods: validasi input (400) & pembuatan periode pertama (201)', async () => {
    const badDate = await api()
      .post('/api/v1/calendar/periods')
      .set(authed(tokenA))
      .send({
        name: 'Salah',
        startDate: '2026-11-20',
        endDate: '2026-11-01',
        workdays: [1, 2, 3, 4, 5],
      });
    expect(badDate.status).toBe(400);

    const badWorkdays = await api()
      .post('/api/v1/calendar/periods')
      .set(authed(tokenA))
      .send({
        name: 'Duplikat',
        startDate: '2026-11-01',
        endDate: '2026-11-20',
        workdays: [1, 1],
      });
    expect(badWorkdays.status).toBe(400);

    const created = await api()
      .post('/api/v1/calendar/periods')
      .set(authed(tokenA))
      .send({
        name: 'Magang Gelombang 1',
        institution: 'PT Nusantara Digital',
        startDate: '2026-11-02',
        endDate: '2026-11-20',
        workdays: [1, 2, 3, 4, 5],
        targetLogCount: 14,
      });

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      name: 'Magang Gelombang 1',
      institution: 'PT Nusantara Digital',
      startDate: '2026-11-02',
      endDate: '2026-11-20',
      workdays: [1, 2, 3, 4, 5],
      targetLogCount: 14,
      isActive: true,
    });
    periodA1Id = created.body.id;
  });

  it('POST /calendar/periods: menolak tumpang tindih (409) & menjaga satu periode aktif secara transaksional', async () => {
    const overlap = await api()
      .post('/api/v1/calendar/periods')
      .set(authed(tokenA))
      .send({
        name: 'Tumpang Tindih',
        startDate: '2026-11-15',
        endDate: '2026-12-10',
        workdays: [1, 2, 3, 4, 5],
      });
    expect(overlap.status).toBe(409);
    expect(overlap.body.code).toBe('CALENDAR_PERIOD_OVERLAP');

    // Buat periode kedua non-overlap dengan isActive=true -> otomatis menonaktifkan periode 1
    const second = await api()
      .post('/api/v1/calendar/periods')
      .set(authed(tokenA))
      .send({
        name: 'Magang Gelombang 2',
        startDate: '2026-12-01',
        endDate: '2026-12-20',
        workdays: [1, 2, 3, 4, 5],
        isActive: true,
      });
    expect(second.status).toBe(201);
    expect(second.body.isActive).toBe(true);
    periodA2Id = second.body.id;

    const list = await api()
      .get('/api/v1/calendar/periods')
      .set(authed(tokenA));
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);
    expect(list.body.filter((p: { isActive: boolean }) => p.isActive)).toHaveLength(1);
    expect(list.body[0].id).toBe(periodA2Id);

    // Aktifkan kembali periode 1 lewat PATCH
    const reactivate = await api()
      .patch(`/api/v1/calendar/periods/${periodA1Id}`)
      .set(authed(tokenA))
      .send({ isActive: true });
    expect(reactivate.status).toBe(200);
    expect(reactivate.body.isActive).toBe(true);
  });

  it('isolasi lintas pengguna: user B tidak dapat membaca, mengubah, menghapus, atau menulis status ke periode user A', async () => {
    expect(
      (
        await api()
          .patch(`/api/v1/calendar/periods/${periodA1Id}`)
          .set(authed(tokenB))
          .send({ name: 'Bajak' })
      ).status,
    ).toBe(404);

    expect(
      (
        await api()
          .delete(`/api/v1/calendar/periods/${periodA1Id}`)
          .set(authed(tokenB))
      ).status,
    ).toBe(404);

    const foreignStatus = await api()
      .put('/api/v1/calendar/day-statuses/2026-11-03')
      .set(authed(tokenB))
      .send({ status: 'HOLIDAY', periodId: periodA1Id });
    expect(foreignStatus.status).toBe(404);
    expect(foreignStatus.body.code).toBe('CALENDAR_PERIOD_NOT_FOUND');
  });

  it('PUT/GET/DELETE /calendar/day-statuses: upsert tanpa duplikat, tolak di luar periode & rentang > 366 hari', async () => {
    const outOfPeriod = await api()
      .put('/api/v1/calendar/day-statuses/2026-11-28')
      .set(authed(tokenA))
      .send({ status: 'HOLIDAY' });
    expect(outOfPeriod.status).toBe(400);
    expect(outOfPeriod.body.code).toBe('CALENDAR_DATE_OUT_OF_PERIOD');

    const created = await api()
      .put('/api/v1/calendar/day-statuses/2026-11-03')
      .set(authed(tokenA))
      .send({ status: 'HOLIDAY', note: 'Libur nasional' });
    expect(created.status).toBe(200);
    expect(created.body).toMatchObject({
      periodId: periodA1Id,
      date: '2026-11-03',
      status: 'HOLIDAY',
      note: 'Libur nasional',
    });

    // Upsert tanggal yang sama mengganti status tanpa baris ganda
    const updated = await api()
      .put('/api/v1/calendar/day-statuses/2026-11-03')
      .set(authed(tokenA))
      .send({ status: 'SICK', note: 'Demam ringan' });
    expect(updated.status).toBe(200);
    expect(updated.body.id).toBe(created.body.id);
    expect(updated.body).toMatchObject({ status: 'SICK', note: 'Demam ringan' });

    // Tambah WFH & EXTRA_WORKDAY Sabtu
    expect(
      (
        await api()
          .put('/api/v1/calendar/day-statuses/2026-11-06')
          .set(authed(tokenA))
          .send({ status: 'WFH', note: 'WFH Jumat' })
      ).status,
    ).toBe(200);
    expect(
      (
        await api()
          .put('/api/v1/calendar/day-statuses/2026-11-07')
          .set(authed(tokenA))
          .send({ status: 'EXTRA_WORKDAY', note: 'Lembur rilis' })
      ).status,
    ).toBe(200);

    // Query > 366 hari ditolak 400
    expect(
      (
        await api()
          .get('/api/v1/calendar/day-statuses?from=2025-01-01&to=2026-01-02')
          .set(authed(tokenA))
      ).status,
    ).toBe(400);

    const listed = await api()
      .get('/api/v1/calendar/day-statuses?from=2026-11-01&to=2026-11-30')
      .set(authed(tokenA));
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(3);
  });

  it('logbook di hari SICK tetap bisa dibuat tanpa mengubah status, dan overview menghitung hari kosong/streak/progress dengan benar', async () => {
    // Buat logbook di 2 Nov (wajib), 3 Nov (SICK - opsional!), 4 Nov (wajib), 6 Nov (WFH), 7 Nov (EXTRA_WORKDAY)
    for (const date of [
      '2026-11-02',
      '2026-11-03',
      '2026-11-04',
      '2026-11-06',
      '2026-11-07',
    ]) {
      const logRes = await api()
        .post('/api/v1/logs')
        .set(authed(tokenA))
        .send({ date, description: `Aktivitas magang ${date}` });
      expect(logRes.status).toBe(201);
    }

    // Overview sampai 2026-11-07 (Sabtu EXTRA_WORKDAY):
    // Hari wajib 2..7: 2(Sen), 4(Rab), 5(Kam - KOSONG!), 6(Jum WFH), 7(Sab EXTRA) = 5 hari
    // 3 Nov (SICK) tidak wajib & statusnya tetap SICK
    // Wajib terisi = 4 (2, 4, 6, 7); missing = [2026-11-05]; streak mundur dari 7: 7(+1), 6(+1), 5(kosong -> break) => 2
    const overview = await api()
      .get('/api/v1/calendar/overview?month=2026-11&today=2026-11-07')
      .set(authed(tokenA));

    expect(overview.status).toBe(200);
    expect(overview.body.hasActivePeriod).toBe(true);
    expect(overview.body.todayStatus).toMatchObject({
      date: '2026-11-07',
      status: 'EXTRA_WORKDAY',
      isRequired: true,
    });
    expect(overview.body.monthSummary).toMatchObject({
      requiredDaysElapsed: 5,
      requiredDaysFilled: 4,
      totalLoggedDaysInMonth: 5,
      missingDates: ['2026-11-05'],
      exemptDaysCount: 1,
      wfhDaysCount: 1,
      extraWorkdaysCount: 1,
      completionRate: 80,
    });
    expect(overview.body.streakDays).toBe(2);

    // Status 3 Nov tetap SICK walau ada logbook
    const statuses = await api()
      .get('/api/v1/calendar/day-statuses?from=2026-11-03&to=2026-11-03')
      .set(authed(tokenA));
    expect(statuses.body[0].status).toBe('SICK');

    // Hapus status 2026-11-03 -> kembali ke hari kerja rutin
    expect(
      (
        await api()
          .delete('/api/v1/calendar/day-statuses/2026-11-03')
          .set(authed(tokenA))
      ).status,
    ).toBe(204);
    expect(
      (
        await api()
          .delete('/api/v1/calendar/day-statuses/2026-11-03')
          .set(authed(tokenA))
      ).status,
    ).toBe(404);

    // Hapus periode kedua
    expect(
      (
        await api()
          .delete(`/api/v1/calendar/periods/${periodA2Id}`)
          .set(authed(tokenA))
      ).status,
    ).toBe(204);
  });
});
