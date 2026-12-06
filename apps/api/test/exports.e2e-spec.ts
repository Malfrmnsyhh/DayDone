import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { strFromU8, unzipSync } from 'fflate';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { FakeGoogleOAuthService } from '../src/auth/google/fake-google-oauth.service.js';
import { GOOGLE_OAUTH_SERVICE } from '../src/auth/google/google-oauth.interface.js';
import { InMemoryStorageProvider } from '../src/storage/in-memory-storage.provider.js';
import { STORAGE_PROVIDER } from '../src/storage/storage.interface.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { assertLocalDatabaseOnly } from './db-safety-guard.js';

const DOCX_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MARKER_A = 'RAHASIA-USER-A-XYZ';
const EMPTY_MESSAGE = 'Belum ada catatan logbook pada bulan ini.';

const binaryParser = (
  res: any,
  callback: (err: Error | null, body: Buffer) => void,
) => {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(chunk));
  res.on('end', () => callback(null, Buffer.concat(chunks)));
};

function docxText(buffer: Buffer): string {
  const files = unzipSync(new Uint8Array(buffer));
  return strFromU8(files['word/document.xml']);
}

describe('Export Logbook Bulanan (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let tokenA: string;
  let tokenB: string;

  const get = (token: string | null, query: string) => {
    const req = request(app.getHttpServer()).get(`/api/v1/logs/export${query}`);
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req.buffer(true).parse(binaryParser);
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

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();

    prisma = app.get<PrismaService>(PrismaService);
    await prisma.attachment.deleteMany();
    await prisma.logEntry.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();

    const loginA = await request(app.getHttpServer())
      .post('/api/v1/auth/google')
      .send({ code: 'code-dev-a', platform: 'MOBILE' });
    tokenA = loginA.body.accessToken;
    const loginB = await request(app.getHttpServer())
      .post('/api/v1/auth/google')
      .send({ code: 'code-dev-b', platform: 'MOBILE' });
    tokenB = loginB.body.accessToken;

    for (const [date, description] of [
      ['2026-11-02', `Rapat awal\nBaris kedua ${MARKER_A}`],
      ['2026-11-30', `Penutupan bulan ${MARKER_A}`],
      ['2026-12-01', `Bulan lain ${MARKER_A}`],
    ]) {
      const res = await request(app.getHttpServer())
        .post('/api/v1/logs')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ date, description });
      expect(res.status).toBe(201);
    }
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.attachment.deleteMany();
      await prisma.logEntry.deleteMany();
      await prisma.session.deleteMany();
      await prisma.user.deleteMany();
    }
    if (app) await app.close();
  });

  it('401 tanpa token', async () => {
    const res = await get(null, '?month=2026-11&format=pdf');
    expect(res.status).toBe(401);
  });

  it('400 untuk month tidak valid atau hilang', async () => {
    expect((await get(tokenA, '?month=2026-13&format=pdf')).status).toBe(400);
    expect((await get(tokenA, '?format=pdf')).status).toBe(400);
  });

  it('400 untuk format tidak valid atau hilang', async () => {
    expect((await get(tokenA, '?month=2026-11&format=xlsx')).status).toBe(400);
    expect((await get(tokenA, '?month=2026-11')).status).toBe(400);
  });

  it('400 untuk tz tidak valid', async () => {
    const bad = '?month=2026-11&format=pdf&tz=';
    expect((await get(tokenA, `${bad}Mars/Base`)).status).toBe(400);
    expect((await get(tokenA, `${bad}%2B07:00`)).status).toBe(400);
  });

  it('200 PDF: header, magic bytes, dan tz default', async () => {
    const res = await get(tokenA, '?month=2026-11&format=pdf');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.headers['content-disposition']).toBe(
      'attachment; filename="daydone-logbook-2026-11.pdf"',
    );
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    const body = res.body as Buffer;
    expect(body.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(body.length).toBeGreaterThan(500);
  });

  it('200 DOCX: header, magic bytes, isi hanya bulan yang diminta', async () => {
    const res = await get(tokenA, '?month=2026-11&format=docx&tz=Asia/Makassar');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain(DOCX_TYPE);
    expect(res.headers['content-disposition']).toBe(
      'attachment; filename="daydone-logbook-2026-11.docx"',
    );
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    const body = res.body as Buffer;
    expect(body.subarray(0, 2).toString('latin1')).toBe('PK');

    const xml = docxText(body);
    expect(xml).toContain('Log Kegiatan — November 2026');
    expect(xml).toContain('2 entri logbook');
    expect(xml).toContain('Rapat awal');
    expect(xml).toContain('Penutupan bulan');
    expect(xml).not.toContain('Bulan lain'); // 2026-12-01 di luar rentang
    expect(xml.indexOf('Rapat awal')).toBeLessThan(
      xml.indexOf('Penutupan bulan'),
    ); // kronologis naik
  });

  it('bulan kosong: 200 dengan dokumen berisi keterangan kosong', async () => {
    const docx = await get(tokenA, '?month=2026-02&format=docx');
    expect(docx.status).toBe(200);
    expect(docxText(docx.body as Buffer)).toContain(EMPTY_MESSAGE);
    const pdf = await get(tokenA, '?month=2026-02&format=pdf');
    expect(pdf.status).toBe(200);
    expect((pdf.body as Buffer).subarray(0, 5).toString('latin1')).toBe('%PDF-');
  });

  it('isolasi lintas user: user B tidak pernah mendapat logbook user A', async () => {
    const res = await get(tokenB, '?month=2026-11&format=docx');
    expect(res.status).toBe(200);
    const xml = docxText(res.body as Buffer);
    expect(xml).not.toContain(MARKER_A);
    expect(xml).not.toContain('Rapat awal');
    expect(xml).toContain(EMPTY_MESSAGE);
  });
});

